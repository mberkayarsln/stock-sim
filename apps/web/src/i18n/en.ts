import type { Messages } from './tr';

export const en: Messages = {
  meta: {
    title: 'Real market, virtual money',
    description: 'Trade US stocks at real-time prices with a $100,000 virtual balance, and learn the stock market one step at a time.',
  },
  nav: { features: 'Features', learn: 'Learn', faq: 'FAQ', cta: 'Get the app', menu: 'Menu', home: 'Home' },
  badges: [
    { aria: 'Download on the App Store' },
    { aria: 'Get it on Google Play' },
  ],
  footer: {
    links: { privacy: 'Privacy policy', terms: 'Terms of use', support: 'Support', deleteAccount: 'Delete account' },
    note: (name: string) => `${name} is a simulation. No real money or real stock trades are involved; content is not investment advice. Price data comes from the IEX exchange.`,
    language: 'Language',
  },
  shots: {
    s01: 'Home',
    s02: 'Stock detail',
    s03: 'Chart scrub',
    s04: 'Order · limit buy',
    s08: 'Discover · Watch',
    s09: 'Price alert',
    s10: 'Learn · levels',
    s11: 'Lesson',
    s12: 'Lesson task',
    s13: 'Task guide',
    s14: 'Notifications',
  },
  home: {
    hero: {
      title: 'Real market. Virtual money.',
      sub: 'Trade US stocks at real-time prices with a $100,000 virtual balance, and learn the stock market one step at a time.',
      meta: 'iOS and Android · English and Turkish',
    },
    steps: {
      title: 'Get started in three steps.',
      items: [
        { title: 'Open your account', body: 'Sign up with Apple, Google or email. A $100,000 virtual balance is waiting in your account.' },
        { title: 'Discover, buy and sell', body: 'Explore US stocks and ETFs at real-time prices, and place market or limit orders.' },
        { title: 'Track and learn', body: 'Follow your portfolio’s profit and loss, and take the next step with the lessons in the Learn tab.' },
      ],
    },
    feats: {
      title: 'The tools of an investing app, without real money.',
      items: [
        {
          title: 'Real-time data',
          body: 'Prices stream from trades on IEX, a US stock exchange. Press and hold the chart to see the date and price of any moment.',
          points: [['Source', 'IEX exchange'], ['Time ranges', '1D, 1W, 1M, 3M, 1Y and longer'], ['Coverage', 'US stocks and ETFs']],
        },
        {
          title: 'Market and limit orders',
          body: 'Place a market order when you want it filled now, or a limit order when you want to set the price. Like the real market, every trade has a cost.',
          points: [['Order types', 'Market, limit'], ['Time in force', 'Day or good-til-cancelled'], ['Commission', '0.04% per trade (virtual)']],
        },
        {
          title: 'Portfolio and profit/loss',
          body: 'See shares, average cost and profit/loss for every position, as an amount and a percentage. Your total account value at a glance.',
          points: [['Position', 'Shares and average cost'], ['Profit/loss', 'Amount and percent, with + and − signs']],
        },
        {
          title: 'Watchlist and price alerts',
          body: 'Swipe a row in Discover to watch a stock. Get a push notification when your target price is hit or an order is filled.',
          points: [['Watchlist', 'One swipe from Discover'], ['Notifications', 'Price alerts, order fills']],
        },
        {
          title: 'AI-assisted market summary',
          body: 'On each stock page, a short note summarising its recent movement in a few sentences. For information only; it is not a buy or sell recommendation.',
          points: [],
        },
      ],
      notes: { holdings: 'holdings', insight: 'AI card' },
    },
    soon: { tag: 'Coming soon', text: 'Borsa Istanbul (BIST) and funds.' },
    learn: {
      title: '8 levels, 57 lessons.',
      sub: 'From the basics to psychology, each lesson takes a few minutes. Finishing a level unlocks the next, and you can revisit completed lessons at any time.',
      count: (n: number) => `${n} lessons`,
      levels: [
        ['Basics', 'Stock market, shares, order types, commission'],
        ['Portfolio', 'Positions, average cost, diversification'],
        ['Charts and technical analysis', 'Candlesticks, trends, support and resistance, volume'],
        ['Fundamental analysis', 'Business model, revenue and profit, valuation'],
        ['Market structure and instruments', 'Indices, ETFs, IPOs'],
        ['Macroeconomics', 'Interest rates, inflation, central banks, cycles'],
        ['Risk and strategy', 'Position sizing, stop-loss, the long term'],
        ['Psychology and advanced topics', 'FOMO, panic selling, herd behaviour'],
      ],
    },
    task: {
      title: 'Do what you read, in the app.',
      body: 'Some lessons end with a task. The task guide takes you to the right screen and highlights the step to tap; the task completes on its own when the action happens.',
      steps: ['Add a stock to your watchlist', 'Place your first limit buy order', 'Diversify your portfolio across different stocks'],
    },
    trust: {
      title: 'No real money. Not investment advice.',
      sub: (name: string) => `${name} is a place to learn. We are clear about what it does and what it does not.`,
      items: [
        { k: 'Virtual balance', v: 'The $100,000 is virtual money; it cannot be deposited or withdrawn. No trade is ever executed at a real broker.' },
        { k: 'Where prices come from', v: 'Prices come from IEX, a US stock exchange. This is not the consolidated price of the whole market, so you may see small differences from other sources.' },
        { k: 'Your account is yours', v: 'You can delete your account and all your data at any time in the app, under Profile → Delete account.' },
        { k: 'AI summary', v: 'Summaries are for information only; they are not a recommendation to buy or sell.' },
      ],
    },
    faqTitle: 'Frequently asked questions',
    faq: (email: string): [string, string][] => [
      ['Am I trading with real money?', 'No. Every trade uses the virtual balance; no real money is deposited and no real shares are bought or sold. Nothing in the app is investment advice.'],
      ['Are prices real or delayed?', 'Prices are real and live; they come from trades on IEX, a US stock exchange. IEX is only part of the market, so there may be small differences from sources that show the consolidated price.'],
      ['Which markets are available?', 'US stocks and ETFs for now. Borsa Istanbul (BIST) and funds are coming soon.'],
      ['What happens if my balance runs out?', 'If your cash is not enough to cover an order, you cannot place new buy orders. You can sell the shares you hold to get cash back.'],
      ['How do I delete my account?', `In the app, go to Profile → Delete account. If you cannot access the app, write to ${email}; details are on the Delete account page.`],
      ['How is my data protected?', 'You sign in with Apple, Google or email, and you can lock the app with Face ID if you like. Our Privacy policy explains which data we collect and why.'],
    ],
    cta: 'Learn the stock market without risking real money.',
  },
  pages: {
    updated: 'Last updated: 1 October 2026',
    toc: 'Contents',
    placeholder: [
      '[Placeholder paragraph] The final text of this section will be prepared with your legal counsel.',
      '[Placeholder paragraph] Where needed, clauses, definitions and links appear in this body style.',
    ],
    privacy: {
      title: 'Privacy policy',
      intro: (name: string) => `[Placeholder text] This policy explains which personal data we collect when you use the ${name} app and this website, how we use it and what your rights are.`,
      sections: [['Scope', 1], ['Data we collect', 2], ['How we use data', 2], ['Third-party services', 1], ['Retention', 1], ['Your rights', 2], ['Contact', 1]],
    },
    terms: {
      title: 'Terms of use',
      intro: (name: string) => `[Placeholder text] These terms govern your use of the ${name} app. By using the app you accept these terms.`,
      sections: [['Nature of the service', 2], ['Account', 1], ['Virtual balance and trades', 2], ['Market data', 1], ['Not investment advice', 1], ['Limitation of liability', 1], ['Changes', 1], ['Contact', 1]],
    },
    support: {
      title: 'Support',
      lead: 'Having a problem or have a question? Write to us by email.',
      emailLabel: 'Email',
      emailHint: 'Tell us the email address you use in the app and your device (e.g. iPhone 15, iOS 18) so we can help you faster.',
      faqTitle: 'Frequently asked questions',
    },
    deleteAccount: {
      title: 'Delete your account',
      lead: (name: string) => `You can delete your ${name} account and all data linked to it at any time. Deletion cannot be undone.`,
      inAppTitle: 'In the app',
      steps: [
        'Open the app and go to the Profile tab.',
        'Tap Delete account at the bottom.',
        'Confirm with Delete permanently. If you signed in with Apple, you will be asked to verify your Apple ID once more.',
        'Your account and data are deleted and you are signed out.',
      ],
      noAccessTitle: 'If you cannot access the app',
      noAccess: 'Write from the email address registered to your account, with “Delete account” in the subject line, to:',
      noAccessAfter: 'If you signed in with Apple or Google, include the email address associated with that account. Once we verify your identity, we will delete your account and confirm by email.',
      dataTitle: 'What gets deleted',
      data: [
        'Account details: first name, last name, email address, sign-in method',
        'Virtual balance, portfolio, positions and order history',
        'Watchlist and price alerts',
        'Lesson progress and streak',
        'Notifications, notification preferences and device registrations',
        'Sign in with Apple link (also removed from your Apple account)',
      ],
      retention: '[Placeholder: if any records must be kept for legal reasons, which ones and for how long will be stated here.]',
    },
  },
};
