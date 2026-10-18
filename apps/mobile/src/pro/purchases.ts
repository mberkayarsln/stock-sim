import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import type PurchasesType from 'react-native-purchases';
import type { PurchasesPackage } from 'react-native-purchases';
import { env } from '@/config/env';
import { apiFetch } from '@/api/client';
import { queryClient } from '@/api/query-client';
import { ProStatus } from '@/api/types';

type Purchases = typeof PurchasesType;

export type PlanId = 'yearly' | 'monthly';

export interface PlanOffer {
  id: PlanId;
  pkg: PurchasesPackage;
  price: string;
  monthlyPrice: string | null;
  trial: boolean;
}

export function savingsPct(plans: PlanOffer[]): number | null {
  const yearly = plans.find((p) => p.id === 'yearly')?.pkg.product.price;
  const monthly = plans.find((p) => p.id === 'monthly')?.pkg.product.price;
  if (!yearly || !monthly) return null;
  const pct = Math.round((1 - yearly / (monthly * 12)) * 100);
  return pct > 0 ? pct : null;
}

let sdk: Purchases | null | undefined;
let configuredFor: string | null = null;

function purchases(): Purchases | null {
  if (sdk !== undefined) return sdk;
  const supported = Platform.OS === 'ios' && !!env.revenueCatIosKey && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;
  sdk = supported ? (require('react-native-purchases').default as Purchases) : null;
  return sdk;
}

export function purchasesAvailable(): boolean {
  return purchases() !== null;
}

export async function identifyPurchaser(userId: string | null): Promise<void> {
  const rc = purchases();
  if (!rc) return;
  if (!userId) {
    if (configuredFor) {
      configuredFor = null;
      await rc.logOut().catch(() => undefined);
    }
    return;
  }
  if (configuredFor === userId) return;
  if (!(await rc.isConfigured())) {
    rc.configure({ apiKey: env.revenueCatIosKey!, appUserID: userId });
  } else {
    await rc.logIn(userId);
  }
  configuredFor = userId;
}

export async function loadPlans(): Promise<PlanOffer[]> {
  const rc = purchases();
  if (!rc) return [];
  const offering = (await rc.getOfferings()).current;
  if (!offering) return [];
  const entries: [PlanId, PurchasesPackage | null][] = [
    ['yearly', offering.annual],
    ['monthly', offering.monthly],
  ];
  const packages = entries.filter((e): e is [PlanId, PurchasesPackage] => e[1] !== null);
  const eligibility = await rc
    .checkTrialOrIntroductoryPriceEligibility(packages.map(([, p]) => p.product.identifier))
    .catch(() => ({}) as Record<string, { status: number }>);
  return packages.map(([id, pkg]) => ({
    id,
    pkg,
    price: pkg.product.priceString,
    monthlyPrice: id === 'yearly' ? pkg.product.pricePerMonthString : null,
    trial: !!pkg.product.introPrice && eligibility[pkg.product.identifier]?.status !== 1,
  }));
}

async function syncPro(): Promise<ProStatus> {
  const status = await apiFetch<ProStatus>('/billing/sync', { method: 'POST' });
  await queryClient.invalidateQueries({ queryKey: ['entitlements'] });
  return status;
}

export async function buy(plan: PlanOffer): Promise<'done' | 'cancelled'> {
  const rc = purchases();
  if (!rc) throw new Error('Purchases unavailable');
  try {
    await rc.purchasePackage(plan.pkg);
  } catch (error) {
    if ((error as { userCancelled?: boolean | null }).userCancelled) return 'cancelled';
    throw error;
  }
  await syncPro();
  return 'done';
}

export async function restore(): Promise<boolean> {
  const rc = purchases();
  if (!rc) throw new Error('Purchases unavailable');
  await rc.restorePurchases();
  return (await syncPro()).active;
}

export async function manageSubscription(): Promise<boolean> {
  const rc = purchases();
  if (!rc) return false;
  await rc.showManageSubscriptions();
  return true;
}

export function refreshPro(): Promise<ProStatus> {
  return syncPro();
}
