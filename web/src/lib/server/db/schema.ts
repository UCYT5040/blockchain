import { boolean, index, integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
	id: serial('id').primaryKey(),
	slackId: text('slack_id').notNull().unique(),
	email: text('email'),
	name: text('name'),
	verificationStatus: text('verification_status'),
	yswsEligible: boolean('ysws_eligible').notNull().default(false),
	currency: integer('currency').notNull().default(0),
	tokens: integer('tokens').notNull().default(0),
	isAdmin: boolean('is_admin').notNull().default(false),
	banned: boolean('banned').notNull().default(false),
	banReason: text('ban_reason'),
	startupComputerIds: integer('startup_computer_ids').array().notNull().default([]),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

export const slackRsvpOptOuts = pgTable('slack_rsvp_opt_outs', {
	slackId: text('slack_id').primaryKey(),
	optedOutAt: timestamp('opted_out_at', { withTimezone: true }).notNull().defaultNow()
});

export const computers = pgTable(
	'computers',
	{
		id: serial('id').primaryKey(),
		clientId: text('client_id').notNull().unique(),
		masterKey: text('master_key').notNull(),
		ownerId: integer('owner_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [index('computers_owner_id_idx').on(table.ownerId)]
);

export const currencyTransactions = pgTable(
	'currency_transactions',
	{
		id: serial('id').primaryKey(),
		transactionId: text('transaction_id').notNull().unique(),
		note: text('note').notNull().default(''),
		fromUserId: integer('from_user_id')
			.notNull()
			.references(() => users.id),
		toUserId: integer('to_user_id')
			.notNull()
			.references(() => users.id),
		amount: integer('amount').notNull(),
		needsAuth: boolean('needs_auth').notNull().default(false),
		authorized: boolean('authorized').notNull().default(false),
		processed: boolean('processed').notNull().default(false),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		index('currency_transactions_from_user_id_idx').on(table.fromUserId),
		index('currency_transactions_to_user_id_idx').on(table.toUserId)
	]
);

export const bounties = pgTable('bounties', {
	id: serial('id').primaryKey(),
	name: text('name').notNull(),
	reward: integer('reward').notNull(),
	requirements: text('requirements').notNull(),
	claimedByUserId: integer('claimed_by_user_id').references(() => users.id, {
		onDelete: 'set null'
	}),
	claimedAt: timestamp('claimed_at', { withTimezone: true }),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const players = pgTable('players', {
	username: text('username').primaryKey(),
	gotBeginnerGift: boolean('got_beginner_gift').notNull().default(false),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const recipes = pgTable('recipes', {
	id: serial('id').primaryKey(),
	item: text('item').notNull(),
	tokens: integer('tokens').notNull(),
	unlocked: boolean('unlocked').notNull().default(false),
	image: text('image').notNull(),
	description: text('description').notNull(),
	sortOrder: integer('sort_order').notNull().default(0)
});

export const minecraftAccounts = pgTable(
	'minecraft_accounts',
	{
		id: serial('id').primaryKey(),
		userId: integer('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		username: text('username').notNull().unique(),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [index('minecraft_accounts_user_id_idx').on(table.userId)]
);

export const slackChatMessages = pgTable(
	'slack_chat_messages',
	{
		id: serial('id').primaryKey(),
		slackTs: text('slack_ts').notNull().unique(),
		author: text('author').notNull(),
		content: text('content').notNull(),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [index('slack_chat_messages_created_at_idx').on(table.createdAt)]
);
