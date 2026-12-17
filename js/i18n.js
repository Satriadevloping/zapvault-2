/* ==================================================================
   TEXT  -  English strings used by the shell and Crypto Corner
   Placeholders look like {name}. Newer screens write their English
   text directly in their own file.
   ================================================================== */
const en = {
  // navigation + titles
  nav_home: 'Home', nav_activity: 'Activity', nav_cards: 'Cards', nav_vault: 'Vault', nav_crypto: 'Crypto Corner', nav_crypto_short: 'Crypto', nav_settings: 'Settings',
  title_home: 'Home', title_activity: 'Activity', title_cards: 'Cards', title_vault: 'Vault', title_crypto: 'Crypto Corner', title_settings: 'Settings',
  main_nav: 'Main navigation', brand_home: 'ZapVault home', back: 'Back', quick_actions: 'Quick actions', render_error: 'Something went wrong on this screen.',
  unit_credits: 'Zap Credits', hidden_amount: 'Hidden amount,', offline: 'Offline', no_cash_value: 'Zap Credits and ZVC have no cash value.',
  // home
  spendable: 'Spendable', posted_balance: 'Posted', on_hold: 'On hold', act_send: 'Send', act_request: 'Request', act_add: 'Add Credits', act_move: 'Move to Vault',
  vault_savings: 'Vault savings', zvc_holdings: 'Vaultcoin', goals_count: '{n} goals', goals_count_one: '1 goal', selected_card: 'Selected card', active: 'Active', frozen: 'Frozen',
  recent_activity: 'Recent activity', see_all: 'See all', hide_balances: 'Hide balances',
  campaign_eyebrow: 'Crypto Corner', campaign_title: 'Meet Vaultcoin', campaign_body: 'A fictional coin for practice exchanges with your Zap Credits.', campaign_cta: 'Explore Vaultcoin',
  // transfers
  send_title: 'Send Zap Credits', request_title: 'Request Zap Credits', step_of: 'Step {n} of {total}', phone_label: 'Phone number',
  phone_hint: 'Type a phone number or pick a contact below.', phone_keep_typing: 'Keep typing: phone numbers have 10 digits.', phone_too_long: 'That number has too many digits.',
  no_contact: 'No ZapVault contact found', no_contact_help: 'Nobody in your contacts uses {phone}. Check the number or pick a contact.',
  continue: 'Continue', contacts: 'Contacts', to: 'To', from: 'From', change: 'Change', amount_label: 'Amount', note_label: 'Note (optional)', note_placeholder: 'What is it for?',
  available: 'Available: {amount}', request_hint: 'Nothing is added until they accept.', review: 'Review', review_title: 'Review', edit: 'Edit',
  spendable_after: 'Spendable after', confirm_send: 'Confirm send', create_request: 'Create request',
  send_review_help: 'Confirming puts these credits on hold. They leave your balance only when the send completes.',
  request_review_help: 'Your balance goes up only if {name} accepts.',
  add_title: 'Add Credits', add_sub: 'Virtual top-ups for this practice wallet.', choose_amount: 'Choose an amount', virtual_topup: 'Virtual top-up, no cash value',
  confirm_add: 'Add {amount}', topup_note: 'Zap Credits are virtual. No payment is taken and they have no cash value.',
  // activity
  income_month: 'Income this month', spending_month: 'Spending this month', this_month: 'This month', month_note: 'Vault moves and Vaultcoin exchanges are not counted as income or spending.',
  search_label: 'Search activity', search_placeholder: 'Search names, notes, merchants', filter_type: 'Type', filter_status: 'Status', filter_card: 'Card', all: 'All', all_cards: 'All cards',
  clear_filters: 'Clear filters', results_count: '{n} results', results_count_one: '1 result', empty_filtered: 'No activity matches these filters.', empty_activity: 'No activity yet.',
  type_send: 'Send', type_request: 'Request', type_topup: 'Add Credits', type_purchase: 'Card purchase', type_vault: 'Vault', type_exchange: 'Vaultcoin exchange',
  type_vault_in: 'Moved to Vault', type_vault_out: 'Moved from Vault', type_exchange_buy: 'Bought ZVC', type_exchange_sell: 'Sold ZVC',
  status_pending: 'Pending', status_completed: 'Completed', status_cancelled: 'Cancelled', status_declined: 'Declined',
  title_welcome: 'Starting credits', title_topup: 'Added Credits', title_send: 'Sent to {name}', title_request: 'Requested from {name}',
  title_vault_in: 'To Vault: {name}', title_vault_out: 'From Vault: {name}', title_buy: 'Bought Vaultcoin', title_sell: 'Sold Vaultcoin',
  party_welcome: 'ZapVault starting credits', party_topup: 'Virtual top-up',
  d_type: 'Type', d_status: 'Status', d_amount: 'Amount', d_units: 'Units', d_created: 'Created', d_updated: 'Last update', d_contact: 'Contact', d_merchant: 'Merchant',
  d_goal: 'Goal', d_source: 'Source', d_phone: 'Phone', d_card: 'Card', d_note: 'Note', d_reason: 'Reason', d_effect: 'Effect on balance', d_id: 'Transaction ID',
  d_paid: 'Paid', d_received: 'Received', d_sold: 'Sold',
  effect_added: '+{amount} to your posted balance.', effect_deducted: '-{amount} from your posted balance.', effect_hold: '{amount} on hold. Spendable is lower until this settles.',
  effect_hold_released: 'Hold of {amount} released. No credits left your balance.', effect_none: 'No change to your balance.', effect_request_pending: 'No change until the contact accepts.',
  effect_vault_in: '-{amount} spendable, +{amount} in "{name}".', effect_vault_out: '+{amount} spendable, -{amount} from "{name}".',
  effect_buy: '-{credits}, +{zvc}.', effect_sell: '-{zvc}, +{credits}.',
  reason_frozen: 'Declined: the card is frozen.', reason_insufficient: 'Declined: not enough spendable Zap Credits.',
  pending_actions: 'Waiting on the other side', pending_send_help: '{amount} is on hold. Pick what happens next:', pending_request_help: 'Waiting for {name}. Pick what happens next:',
  sim_deliver: 'Simulate delivery', sim_decline_send: 'Simulate decline', cancel_send: 'Cancel send', sim_accept: 'Simulate: contact accepts', sim_decline_request: 'Simulate: contact declines', cancel_request: 'Cancel request',
  sim_note: 'ZapVault runs only on this device, so these buttons stand in for the other person.', already_settled: 'Already settled. Nothing changed.',
  not_found: 'Not found', not_found_body: 'This transaction is not in this wallet.', back_to_activity: 'Back to Activity',
  // cards
  card_preview: 'Card preview', show_back: 'Show back', show_front: 'Show front', showing_back: 'Showing the back of the card', showing_front: 'Showing the front of the card',
  card_alt_front: '{name} card, front', card_alt_back: '{name} card, back', choose_card: 'Choose a card', nickname_label: 'Nickname for {name}', nickname_placeholder: 'For example: Groceries', save: 'Save',
  frozen_help: 'This card is frozen. Purchases with it are declined.', active_help: 'This card is active. Freeze it to block purchases.',
  freeze: 'Freeze card', unfreeze: 'Unfreeze card', try_purchase: 'Try a purchase', card_activity: 'Card activity',
  purchase_sub: 'Pay a fictional merchant with Zap Credits.', choose_merchant: 'Merchant', pay_with: 'Pay with {name}',
  // vault
  vault_note: 'Moving credits to or from the Vault is not counted as income or spending.', no_goals: 'No goals yet.', saved: 'Saved', target: 'Target', progress: 'Progress',
  goal_remaining: '{amount} to go.', goal_reached: 'Target reached.', goal_over: 'Target reached, {amount} over.', goal_done_badge: 'Reached',
  goal_progress_text: '{pct}: {saved} of {target} saved', add_to_goal: 'Add', withdraw: 'Withdraw', delete: 'Delete', cancel: 'Cancel',
  delete_goal_title: 'Delete "{name}"?', delete_goal_body: 'This goal is empty. It will be removed.', delete_goal_body_saved: '{amount} goes back to your spendable balance.',
  new_goal: 'New goal', goal_name: 'Goal name', goal_name_placeholder: 'For example: New bike', goal_target: 'Target', create_goal: 'Create goal',
  move_title: 'Move credits', goal: 'Goal', direction: 'Direction', dir_in: 'Into Vault', dir_out: 'Back to spendable', in_goal: 'In this goal: {amount}', max: 'Max', move_now: 'Move credits',
  // crypto
  zvc_name: 'Vaultcoin (ZVC)', coin_alt: 'Vaultcoin, a holographic coin with the ZapVault Z', current_rate: 'Rate', per_zvc: 'Zap Credits per ZVC', your_holdings: 'Your holdings',
  rate_history: 'Rate history', period: 'Period', period_1D: '1 day', period_1W: '1 week', period_1M: '1 month',
  chart_label: 'Vaultcoin rate, {period}. Use arrow keys to inspect points.', chart_point: '{when}: {rate} Zap Credits per ZVC',
  chart_help: 'Tap, hover or use the arrow keys to inspect a point.',
  chart_summary: 'Over {period}, ZVC went from {from} to {to} Zap Credits ({change}). High {high}, low {low}.',
  exchange: 'Exchange', exchange_direction: 'Exchange direction', buy_zvc: 'Buy ZVC', sell_zvc: 'Sell ZVC', ex_pay_credits: 'You pay (Zap Credits)', ex_sell_zvc: 'You sell (ZVC)',
  review_quote: 'Review quote', quote_title: 'Your quote', q_you_pay: 'You pay', q_gross: 'Value before fee', q_fee: 'Fee', q_fee_pct: 'Fee ({pct})', q_rate: 'Rate',
  rate_value: '{rate} Zap Credits per ZVC', q_rounding: 'Rounding', round_zvc: 'Rounded down to 0.0001 ZVC', round_credits: 'Rounded down to 0.01 Zap Credits',
  q_receive: 'You receive exactly', q_expires: 'Quote valid for', confirm_exchange: 'Confirm exchange',
  // settings
  language: 'Language', hide_balances_help: 'Mask amounts on Home, Cards, Vault, Activity and Crypto Corner.', reduce_motion: 'Reduce motion', reduce_motion_help: 'Swap card flips and transitions for instant changes.',
  install_title: 'Install on iPhone', install_sub: 'Add ZapVault to your Home Screen', about_title: 'About', storage_ok: 'Your wallet is saved in this browser on this device.',
  storage_temp: 'Temporary session: this browser is not letting ZapVault save. Your wallet resets when you close it.', storage_temp_short: 'Temporary session. Nothing is saved after you close this tab.',
  reset_wallet: 'Reset wallet', reset_title: 'Reset this wallet?', reset_body: 'All activity, goals and card settings go back to the starting demo wallet. Language and display settings stay. This cannot be undone.', reset_confirm: 'Reset wallet',
  install_iphone: 'On iPhone (Safari)', ios_step1: 'Open the hosted HTTPS URL in Safari.', ios_step2: 'Tap Share, then Add to Home Screen.', ios_step3: 'Turn on Open as Web App if Safari offers it, then tap Add.',
  ios_note: 'Safari has no install button inside web pages, so these steps are the way in. ZapVault then opens full screen from its own icon.',
  install_other: 'On a computer or Android', install_button: 'Install ZapVault', install_menu_help: 'If your browser supports it, look for Install or Add to Home screen in its menu.',
  install_optional: 'Installing is optional. ZapVault also works as a normal website.', installed_already: 'ZapVault is running as an installed app.',
  about_units: 'Zap Credits and Vaultcoin (ZVC) are fictional units with no cash value.',
  about_local: 'Everything stays in this browser: contacts, merchants and phone numbers are made up, and nothing connects to banks, payment networks or blockchains.',
  about_fiction: 'Each person who opens ZapVault gets their own wallet, stored only on their device.', version: 'Version {v}',
  // toasts
  toast_send_created: 'Send created. Credits are on hold.', toast_request_created: 'Request created.', toast_send_done: 'Send completed.', toast_send_declined: 'Send declined. Hold released.',
  toast_send_cancelled: 'Send cancelled. Hold released.', toast_request_done: 'Request accepted. Credits added.', toast_request_declined: 'Request declined.', toast_request_cancelled: 'Request cancelled.',
  toast_topup: 'Credits added.', toast_nickname: 'Nickname saved.', toast_frozen: '{name} card frozen.', toast_unfrozen: '{name} card unfrozen.',
  toast_purchase_ok: 'Purchase approved.', toast_purchase_declined: '{reason}', toast_goal_created: 'Goal "{name}" created.', toast_goal_deleted: 'Goal deleted.',
  toast_moved_in: 'Moved {amount} into {name}.', toast_moved_out: 'Moved {amount} out of {name}.', toast_exchanged: 'Exchange complete.', toast_reset: 'Wallet reset.',
  toast_offline_ready: 'Ready to work offline.', toast_updated: 'ZapVault was updated.', reload: 'Reload', toast_installed: 'ZapVault installed.',
  // errors
  err_amount_empty: 'Enter an amount.', err_amount_invalid: 'Use numbers only, like 12.50.', err_amount_decimals: 'Use at most 2 decimals.', err_amount_decimals_zvc: 'Use at most 4 decimals for ZVC.',
  err_amount_too_large: 'That amount is too large.', err_amount_zero: 'Enter an amount above zero.', err_insufficient: 'Not enough spendable Zap Credits.',
  err_goal_insufficient: 'This goal does not hold that much.', err_zvc_insufficient: 'You do not hold that much ZVC.', err_zero_output: 'Too small: this exchange would give you nothing. Enter a larger amount.',
  err_quote_expired: 'This quote expired. Review a new quote.', err_quote_missing: 'Review a quote first.', err_quote_mismatch: 'Quote check failed. Review a new quote.',
  err_contact_missing: 'Pick a contact first.', err_not_found: 'Not found.', err_state: 'That action is not available right now.', err_topup_invalid: 'Pick one of the listed amounts.',
  err_goal_name: 'Give the goal a name.', err_pick_merchant: 'Pick a merchant.', err_pick_topup: 'Pick an amount.'
};


/* ==================================================================
   v2 TEXT: CAD money, live crypto, Zap meme coin, editable balances
   (these lines replace the matching v1 lines above)
   ================================================================== */
Object.assign(en, {
  unit_credits: 'CAD', no_cash_value: 'Demo app. Not a real bank account.', demo_label: 'Demo app: not a real bank account', demo_short: 'Demo',
  act_add: 'Add money', crypto_value: 'Crypto', coins_count: '{n} coins', coins_count_one: '1 coin', coins_count_waiting: '{n} coins, loading prices',
  campaign_title: 'Meet Zap', campaign_body: 'The ZapVault meme coin. Its price moves all day, just for fun.', campaign_cta: 'Open Crypto Corner',
  send_title: 'Send money', request_title: 'Request money', add_title: 'Add money', add_sub: 'Top up your demo balance.', virtual_topup: 'Demo top-up',
  topup_note: 'Demo money: no payment is taken.', title_topup: 'Added money', title_welcome: 'Starting balance', party_welcome: 'ZapVault starting balance', party_topup: 'Demo top-up',
  party_settings: 'Edited in Settings', title_adjust_cad: 'Balance edited', title_adjust_goal: 'Vault edited: {name}', title_adjust_coin: '{coin} holdings edited',
  effect_adjust_up: '+{amount}, set in Settings.', effect_adjust_down: '-{amount}, set in Settings.',
  type_adjust: 'Settings edit', type_exchange: 'Crypto exchange', type_exchange_buy: 'Crypto buy', type_exchange_sell: 'Crypto sell',
  title_buy: 'Bought {coin}', title_sell: 'Sold {coin}', effect_buy: '-{cad}, +{coin}.', effect_sell: '-{coin}, +{cad}.',
  month_note: 'Vault moves, crypto exchanges and Settings edits are not counted as income or spending.',
  reason_insufficient: 'Declined: not enough spendable money.', err_insufficient: 'Not enough spendable money.',
  purchase_sub: 'Pay a made-up shop with your demo balance.', zvc_holdings: 'Crypto',
  up: 'Up', down: 'Down', market: 'Market', search_coins: 'Search coins', no_coins_match: 'No coin matches that search.',
  market_live: 'Live prices, updated {when}', market_loading: 'Loading live prices...', market_offline_saved: 'Offline. Showing prices saved at {when}',
  market_offline_none: 'Offline. Live prices appear once you are back online.', market_limited: 'Price source is busy. Showing prices from {when}; trying again soon.',
  market_limited_none: 'Price source is busy. Trying again soon.', market_failed: 'Could not reach the price source. Showing prices from {when}',
  market_failed_none: 'Could not reach the price source. Try Refresh.', data_by: 'Price data by', refresh: 'Refresh',
  simulated: 'simulated', meme_coin: 'Meme coin', zap_name: 'Zap (ZAP)', coin_alt: 'Zap coin, a holographic coin with the ZapVault Z',
  zap_note: 'Zap is a made-up meme coin. Its price is simulated and changes every few seconds.', open_coin: 'Open {coin}',
  your_crypto: 'Your crypto', no_holdings: 'You do not hold any coins yet.', waiting_prices: '{n} of your coins are waiting for live prices.',
  edit_in_settings: 'Change amounts in', balances_title: 'Edit balances', balances_sub: 'CAD balance, Vault savings and crypto holdings',
  balances_help: 'Set any amount. Each change is saved to Activity as a Settings edit.',
  price_history: 'Price history', chart_loading: 'Loading chart...', chart_unavailable: 'Chart not available right now. It needs a connection the first time.',
  chart_saved: 'Offline: showing the last saved chart.', chart_label: '{coin} price, {period}. Use arrow keys to inspect points.',
  chart_point: '{when}: {price}', chart_summary: 'Over {period}, {coin} went from {from} to {to} ({change}). High {high}, low {low}.',
  rate_value: '{rate} per {coin}', round_coin: 'Rounded down to 0.00000001 of a coin', round_cad: 'Rounded down to the cent',
  buy_coin: 'Buy {coin}', sell_coin: 'Sell {coin}', ex_pay_cad: 'You pay (CAD)', ex_sell_coin: 'You sell ({coin})',
  coin_unknown: 'Coin not loaded', coin_unknown_body: 'This coin has no price yet. Go back online or tap Refresh.',
  price_cad: 'Price (CAD)', last_24h: 'last 24 h', edit_holdings: 'Edit holdings', cad_balance: 'CAD balance',
  cad_hold_note: '{amount} is on hold for pending sends and is not part of this number.', goal_target_is: 'Target {amount}',
  crypto_holdings: 'Crypto holdings', add_coin: 'Add a coin', choose_coin: 'Choose a coin', market_loading_settings: 'More coins appear once live prices load.',
  balances_log_note: 'Set a coin to 0 to remove it.', toast_no_change: 'No change.', toast_balance_saved: 'Saved. Logged in Activity.',
  err_no_price: 'No live price yet. Try again in a moment.', err_coin_insufficient: 'You do not hold that much.', err_amount_decimals_coin: 'Use at most 8 decimals.',
  about_units: 'ZapVault is a demo app for fun. Amounts are in CAD but no real money moves.',
  about_local: 'Contacts, shops and phone numbers are made up. Real coin prices come from CoinGecko; Zap is a made-up coin with a simulated price.',
  about_fiction: 'Your wallet is stored only on this device.', zap_holdings: 'Zap'
});

/* ---------- v3: English only, wording fixes ---------- */
Object.assign(en, {
  nav_transfer: 'Transfer', title_transfer: 'Transfer', nav_crypto_short: 'Crypto',
  zap_name: 'Zap Coin (ZAP)', coin_alt: 'Zap Coin, a holographic coin with the ZapVault Z', open_coin: 'Open {coin}',
  zap_note: 'Zap Coin is the ZapVault meme coin. Its price is simulated and moves every few seconds.',
  campaign_title: 'Meet Zap Coin', campaign_body: 'The ZapVault meme coin. Its price moves all day.', campaign_cta: 'Open Crypto Corner',
  market_live: 'Live prices, updated {when}. Refreshes every 15 seconds.', market_paused: 'Live prices from {when}. Auto-refresh is off (Settings).',
  edit_in_settings: 'Change amounts in', balances_title: 'Edit balances',
  err_insufficient: 'Not enough money in your account.', toast_exchanged: 'Order complete.',
  confirm_exchange: 'Confirm order', review_quote: 'Review order', quote_title: 'Your order',
  err_amount_decimals: 'Use at most 2 decimals.', err_name_empty: 'Enter a name.', err_date_invalid: 'Pick a valid date and time.'
});

export const DICTS = { en };
export function setLang() { /* v3 is English only */ }
export function t(key, vars) {
  let s = en[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
  return s;
}
