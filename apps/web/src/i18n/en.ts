import type { Messages } from './tr';

export const en: Messages = {
  meta: {
    title: 'Real market, virtual money',
    description: 'Trade US stocks, ETFs and options at real-time prices with a $100,000 virtual balance, compete on the weekly leaderboard, and learn the market through 16 levels of lessons.',
  },
  nav: { features: 'Features', pro: 'Pro', learn: 'Learn', faq: 'FAQ', cta: 'Get the app', menu: 'Menu', home: 'Home' },
  badges: [{ aria: 'Download on the App Store' }],
  footer: {
    links: { privacy: 'Privacy policy', terms: 'Terms of use', support: 'Support', deleteAccount: 'Delete account' },
    note: (name: string) => `${name} is a simulation. No real money or real trades are involved; content is not investment advice. Stock prices come from the IEX exchange and option prices from an indicative feed.`,
    language: 'Language',
  },
  shots: {
    s01: 'Home',
    s02: 'Stock detail',
    s03: 'Live chart',
    s04: 'Order screen',
    s08: 'Discover and watch',
    s09: 'Price alert',
    s10: 'Learn · levels',
    s11: 'Lesson',
    s12: 'Lesson task',
    s13: 'Task guide',
    s14: 'Notifications',
    s15: 'Option chain',
    s16: 'Contract detail',
    s17: 'Weekly leaderboard',
    s18: 'Stock Sim Pro',
  },
  home: {
    hero: {
      title: 'Real market. Virtual money.',
      sub: 'Trade US stocks, ETFs and options at real-time prices with a $100,000 virtual balance, compete on the weekly leaderboard, and learn the market one step at a time.',
      meta: 'For iPhone · English and Turkish',
    },
    steps: {
      title: 'Get started in three steps.',
      items: [
        { title: 'Start right away', body: 'Start as a guest without an account, or sign up with Apple, Google or email. A $100,000 virtual balance is ready.' },
        { title: 'Discover, buy and sell', body: 'Explore US stocks and ETFs at live prices, place market or limit orders, and buy options if you like.' },
        { title: 'Compete and learn', body: 'Follow your profit and loss, see your place on the weekly leaderboard, and take the next step with the lessons in the Learn tab.' },
      ],
    },
    feats: {
      title: 'The tools of an investing app, without real money.',
      items: [
        {
          title: 'Real-time data and a live chart',
          body: 'Prices stream from trades on IEX, a US stock exchange, and the chart moves with every new trade. Press and hold the chart to see the date and price of any moment.',
          points: [['Source', 'IEX exchange, real time'], ['Time ranges', '1D, 1W, 1M, 3M, 1Y, 5Y'], ['Coverage', 'US stocks and ETFs']],
        },
        {
          title: 'Market and limit orders',
          body: 'Place a market order when you want it filled now, or a limit order when you want to set the price. Limit orders fill the moment the price arrives; like the real market, every trade has a cost.',
          points: [['Order types', 'Market, limit'], ['Time in force', 'Day or good-til-cancelled'], ['Commission', '0.04% per trade (virtual)']],
        },
        {
          title: 'Options trading',
          body: 'Buy calls and puts on US stocks and ETFs and close them whenever you want. The option chain, break-even price, maximum loss and the Greeks are in front of you at every step; contracts that expire are settled automatically.',
          points: [['Contracts', 'Calls and puts, 1 contract = 100 shares'], ['Prices', 'Live bid/ask, indicative feed'], ['Commission', '$0.65 per contract (virtual)']],
        },
        {
          title: 'Portfolio and profit/loss',
          body: 'See quantity, average cost and profit/loss for every position, as an amount and a percentage. Track how your account value changed since the start, today, this week or this month.',
          points: [['Positions', 'Stocks, ETFs and options'], ['Change', 'Since start, today, this week, this month']],
        },
        {
          title: 'Weekly leaderboard',
          body: 'Every week everyone starts from the same line. Get ranked by your return and pick a nickname and an avatar; the leaderboard refreshes every minute while the market is open. You can choose to stay off the list.',
          points: [['Periods', 'Weekly, monthly, yearly'], ['Refresh', 'Every minute during the session']],
        },
        {
          title: 'Watchlist and price alerts',
          body: 'Add a stock to your watchlist from Discover with a single tap. Get an instant notification when your target price is reached or your order is filled.',
          points: [['Watchlist', 'One tap from Discover'], ['Notifications', 'Price alerts, order fills, expirations']],
        },
        {
          title: 'AI analysis',
          body: 'On the stock detail, a short note that sums up the stock’s recent move in a few sentences, plus a related lesson. It is for information only and contains no buy or sell recommendation.',
          points: [],
        },
      ] as { title: string; body: string; points: [string, string][] }[],
      notes: { holdings: 'holdings', insight: 'AI analysis' },
    },
    soon: { tag: 'Coming soon', text: 'Borsa Istanbul (BIST) and funds.' },
    pro: {
      title: 'Start free, remove the limits with Pro.',
      sub: 'The core simulator and the first five levels are free. Pro unlocks options, AI analysis, alerts and every lesson without limits. It gives no advantage on the leaderboard, and virtual money is never sold.',
      free: {
        name: 'Free',
        price: '$0',
        items: ['Stock and ETF trading', 'Weekly leaderboard', '3 option buys a day', '3 AI analyses a day', 'Up to 3 active price alerts', 'Lesson levels 1–5'],
      },
      plus: {
        name: 'Pro',
        monthly: '$4.99 / month',
        yearly: 'or $41.99 / year · save 30%',
        trial: 'Try 7 days free',
        items: ['Unlimited option trades', 'Unlimited AI analysis', 'Unlimited price alerts', 'All lessons (levels 1–16)', 'Reset your portfolio and start over with $100,000'],
      },
      note: 'The subscription is purchased through the App Store and renews automatically unless cancelled at least 24 hours before the end of the period. Prices are in US dollars; local App Store prices apply in other countries.',
    },
    learn: {
      title: '16 levels, 197 lessons.',
      sub: 'From the basics to options, each lesson takes a few minutes. Finish a level to unlock the next, keep a streak with the daily program, and revisit completed lessons any time.',
      proNote: 'Levels 1–5 are free, 6–16 with Pro.',
      count: (n: number) => `${n} lessons`,
      levels: [
        ['Introduction to investing', 'Money, inflation, stocks, indices'],
        ['First trades', 'Order book, order types, costs'],
        ['Portfolio basics', 'Cost, profit and loss, diversification'],
        ['Market structure and tools', 'Indices, ETFs, sectors, company actions'],
        ['Reading charts', 'Candles, trend, support, patterns'],
        ['Technical indicators', 'Moving averages, RSI, MACD, Bollinger'],
        ['Knowing the company', 'Business model, statements, margins'],
        ['Valuation', 'Multiples, DCF, intrinsic value'],
        ['Macroeconomics', 'Rates, inflation, cycles, currency'],
        ['Calculated risk', 'Stop-loss, position size, risk/reward'],
        ['Starter strategies', 'Buy and hold, DCA, index, dividends'],
        ['Investor psychology', 'Emotions, biases, discipline'],
        ['Advanced strategies', 'Trend, momentum, swing, test, plan'],
        ['Other markets', 'Bonds, gold, FX, crypto, funds, BIST'],
        ['Leverage and derivatives', 'Short selling, margin, options, futures'],
        ['Moving to real money', 'Brokers, tax, safety, plan'],
      ] as [string, string][],
    },
    task: {
      title: 'Do what you read, in the app.',
      body: 'Some lessons end with a task. The task guide takes you to the right screen and highlights the step to tap; the task completes itself when the event happens.',
      steps: ['Add a stock to your watchlist', 'Place your first limit buy order', 'Diversify your portfolio with different stocks'],
    },
    trust: {
      title: 'No real money. Not investment advice.',
      sub: (name: string) => `${name} is a place to learn. We say clearly what it does and what it doesn’t.`,
      items: [
        { k: 'Virtual balance', v: 'The $100,000 is virtual money; it can’t be deposited, withdrawn or bought. No trade is ever executed at a real broker.' },
        { k: 'Where the data comes from', v: 'Stock prices come from IEX, a US exchange, and option prices from an indicative feed. You may see small differences from consolidated market prices.' },
        { k: 'A fair leaderboard', v: 'Pro only unlocks extra features; it gives no better prices and no extra virtual money. Everyone competes on equal terms.' },
        { k: 'Your account is yours', v: 'You can delete your account and all your data from the app at any time via Profile → Delete account.' },
      ],
    },
    faqTitle: 'Frequently asked questions',
    faq: (email: string): [string, string][] => [
      ['Am I trading with real money?', 'No. Every trade uses the virtual balance; no real money is deposited and no real stocks or options are bought or sold. Content in the app is not investment advice.'],
      ['Do I need an account?', 'No. You can start right away as a guest. To join the weekly leaderboard and go Pro, create an account with Apple or Google; your portfolio and lesson progress move to it.'],
      ['Are prices real or delayed?', 'Stock prices are real and live; they come from trades on IEX, a US exchange. Option prices are indicative and may be a few seconds behind. You may see small differences from sources that show consolidated prices.'],
      ['Which markets are available?', 'US stocks, ETFs and their options. Borsa Istanbul (BIST) and funds are coming soon.'],
      ['What does Pro add?', 'Unlimited option trades, unlimited AI analysis and price alerts, lesson levels 6–16 and portfolio reset. The first 7 days are free; you can cancel any time in your App Store settings.'],
      ['What happens if my balance runs out?', 'If your cash can’t cover an order, you can’t place new buy orders. Sell what you hold to free up cash, or reset your portfolio with Pro and start over with $100,000.'],
      ['How do I delete my account?', `In the app, go to Profile → Delete account. If you can’t access the app, write to ${email}; details are on the Delete account page.`],
    ],
    cta: 'Learn the stock market without risking real money.',
  },
  pages: {
    updated: 'Last updated: October 17, 2026',
    toc: 'Contents',
    privacy: {
      title: 'Privacy policy',
      intro: (name: string) => `This policy explains which personal data we process when you use the ${name} app and this website, why and how we use it, and your rights under the GDPR and Turkey’s KVKK (Law No. 6698).`,
      sections: [
        ['Data controller', [
          'The app is developed and operated by Mustafa Berkay Arslan, who is the data controller. For any privacy question, write to support@stockmarketsimulator.app.',
        ]],
        ['Data we collect', [
          'Account data: email address, sign-in method (Apple, Google or email) and, if you provide them, first name, last name, phone number and date of birth. When you start as a guest, only an anonymous account ID is created.',
          'App data: nickname and avatar, virtual balance, positions and order history, watchlist, price alerts, lesson progress and streak, notification preferences, leaderboard results and daily usage counters (e.g. AI analysis allowance).',
          'Device data: your device’s push notification token, so we can send notifications.',
          'Subscription data: the status of your Pro subscription and its trial and renewal dates. Payments are processed by Apple; we have no access to your card details.',
          'We do not collect data for advertising or tracking, and we do not sell your data.',
        ]],
        ['How we use data', [
          'To create your account and sign you in, run your virtual trades and portfolio, store your progress in lessons and tasks, compute the leaderboard and send notifications.',
          'To verify your Pro subscription and apply feature limits.',
          'To keep the app secure and prevent abuse. Our legal bases are performance of a contract, legitimate interests and, where required, your consent.',
        ]],
        ['Third-party services', [
          'Supabase (authentication and database), Render (server hosting, Germany), Apple and Google (sign-in), the Apple App Store and RevenueCat (subscription purchase and verification), Expo (push notification delivery), Cloudflare (website and email routing).',
          'No personal data is shared with Alpaca (market data) or Google Gemini (AI analysis); only ticker symbols and market data are sent to them.',
          'Some of these services may process data outside your country. Such transfers happen only as needed to provide the service and under the providers’ data protection commitments.',
        ]],
        ['Retention', [
          'We keep your data for as long as your account exists. When you delete your account, your account and app data are permanently deleted. Subscription records may be kept by Apple and RevenueCat under their own policies.',
        ]],
        ['Your rights', [
          'You have the right to access your data, ask for it to be corrected or deleted, object to its processing and request a copy. You can delete your account yourself in the app via Profile → Delete account.',
          'For any other request, write to support@stockmarketsimulator.app; we reply within 30 days.',
        ]],
        ['Children', [
          'The app is not directed at children under 13, and we do not knowingly collect data from them.',
        ]],
        ['Changes', [
          'When we update this policy we change the date on this page, and we announce significant changes in the app.',
        ]],
      ] as [string, string[]][],
    },
    terms: {
      title: 'Terms of use',
      intro: (name: string) => `These terms govern your use of the ${name} app. By using the app you accept these terms. For apps downloaded from the App Store, Apple’s Standard Licensed Application End User License Agreement (EULA) also applies.`,
      sections: [
        ['What the service is', [
          'Stock Sim is an educational simulation app. It does not offer real money, real securities or derivatives trading, brokerage or investment advisory services.',
        ]],
        ['Account', [
          'You can use the app as a guest or by creating an account with Apple, Google or email. You are responsible for keeping your account secure. If you sign out of a guest session, your guest data may be lost.',
        ]],
        ['Virtual balance and trades', [
          'Balances, positions and profit/loss are entirely virtual; they have no real value and can’t be cashed out, transferred or purchased.',
          'Orders fill according to the simulation’s rules and may differ from real-market outcomes. We may correct virtual balances and trades to fix errors or prevent abuse.',
        ]],
        ['Pro subscription', [
          'Pro is an auto-renewing monthly or yearly subscription purchased through the App Store. Payment is charged to your Apple account when you confirm the purchase.',
          'The subscription renews automatically for the same period and price unless cancelled at least 24 hours before the end of the current period. You can manage and cancel it in your App Store account settings.',
          'When a free trial is offered, any unused part of the trial is forfeited when you purchase a subscription. Refunds are handled under Apple’s refund policy.',
        ]],
        ['Market data', [
          'Stock prices come from the IEX exchange and option prices from an indicative feed. Data may be delayed, incomplete or inaccurate and may differ from consolidated market prices.',
        ]],
        ['Not investment advice', [
          'Lessons, AI analyses and other content are for information only and are not investment advice. You are responsible for your real investment decisions.',
        ]],
        ['Acceptable use', [
          'Abusing the app, accessing it with automated tools, manipulating the leaderboard or using offensive nicknames is not allowed. In such cases we may suspend or delete the account.',
        ]],
        ['Limitation of liability', [
          'The app is provided “as is”. To the extent permitted by law, we are not liable for damages arising from your use of the app or the accuracy of its data.',
        ]],
        ['Changes and governing law', [
          'We may update these terms; the current version is published on this page. These terms are governed by the laws of the Republic of Türkiye.',
        ]],
        ['Contact', [
          'For questions, write to support@stockmarketsimulator.app.',
        ]],
      ] as [string, string[]][],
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
        'Lesson progress, streak and leaderboard results',
        'Notifications, notification preferences and device registrations',
        'Sign in with Apple link (also removed from your Apple account)',
      ],
      retention: 'Deleting your account does not cancel a Pro subscription; cancel it separately in your App Store account settings. Purchase records may be kept by Apple and RevenueCat under their own policies.',
    },
  },
};
