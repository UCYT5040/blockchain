import { sql } from 'drizzle-orm';
import {
	boolean,
	check,
	index,
	integer,
	jsonb,
	pgEnum,
	pgTable,
	primaryKey,
	serial,
	text,
	timestamp,
	uniqueIndex
} from 'drizzle-orm/pg-core';

export const resourceRarityEnum = pgEnum('resource_rarity', [
	'common',
	'uncommon',
	'rare',
	'epic',
	'legendary'
]);

export const passOptionKindEnum = pgEnum('pass_option_kind', [
	'resource',
	'resource_group',
	'tokens'
]);

export const recipeCraftStatusEnum = pgEnum('recipe_craft_status', [
	'pending',
	'fulfilled',
	'cancelled'
]);

export const projectStatusEnum = pgEnum('project_status', [
	'draft',
	'submitted',
	'approved',
	'rejected'
]);

export const llamaDealDirectionEnum = pgEnum('llama_deal_direction', ['in', 'out']);

export const referralStatusEnum = pgEnum('referral_status', ['pending', 'granted', 'fraud']);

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
	completedIntro: boolean('completed_intro').notNull().default(false),
	completedShopTutorial: boolean('completed_shop_tutorial').notNull().default(false),
	isTrial: boolean('is_trial').notNull().default(false),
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

export const slackChannelOptOuts = pgTable('slack_channel_opt_outs', {
	slackId: text('slack_id').primaryKey(),
	leftAt: timestamp('left_at', { withTimezone: true }).notNull().defaultNow()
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

export const computerPairingSessions = pgTable(
	'computer_pairing_sessions',
	{
		id: serial('id').primaryKey(),
		code: text('code').notNull(),
		claimTokenHash: text('claim_token_hash').notNull().unique(),
		inGameComputerId: integer('in_game_computer_id'),
		computerLabel: text('computer_label'),
		approvedComputerId: integer('approved_computer_id').references(() => computers.id, {
			onDelete: 'cascade'
		}),
		expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		index('computer_pairing_sessions_code_idx').on(table.code),
		index('computer_pairing_sessions_expires_at_idx').on(table.expiresAt)
	]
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

export const resourceGroups = pgTable(
	'resource_groups',
	{
		id: serial('id').primaryKey(),
		name: text('name').notNull().unique(),
		description: text('description').notNull().default(''),
		dollarValueCents: integer('dollar_value_cents').notNull(),
		rarity: resourceRarityEnum('rarity').notNull().default('common'),
		sortOrder: integer('sort_order').notNull().default(0),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		check('resource_groups_dollar_value_cents_check', sql`${table.dollarValueCents} >= 0`)
	]
);

export const resources = pgTable(
	'resources',
	{
		id: serial('id').primaryKey(),
		groupId: integer('group_id')
			.notNull()
			.references(() => resourceGroups.id, { onDelete: 'restrict' }),
		name: text('name').notNull().unique(),
		image: text('image').notNull().default(''),
		description: text('description').notNull().default(''),
		dollarValueCentsOverride: integer('dollar_value_cents_override'),
		sortOrder: integer('sort_order').notNull().default(0),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		index('resources_group_id_idx').on(table.groupId),
		check(
			'resources_dollar_value_cents_override_check',
			sql`${table.dollarValueCentsOverride} IS NULL OR ${table.dollarValueCentsOverride} >= 0`
		)
	]
);

export const recipes = pgTable('recipes', {
	id: serial('id').primaryKey(),
	item: text('item').notNull(),
	unlocked: boolean('unlocked').notNull().default(false),
	image: text('image').notNull(),
	description: text('description').notNull(),
	sortOrder: integer('sort_order').notNull().default(0)
});

export const recipeInputs = pgTable(
	'recipe_inputs',
	{
		id: serial('id').primaryKey(),
		recipeId: integer('recipe_id')
			.notNull()
			.references(() => recipes.id, { onDelete: 'cascade' }),
		slotIndex: integer('slot_index').notNull(),
		resourceId: integer('resource_id').references(() => resources.id, { onDelete: 'restrict' }),
		resourceGroupId: integer('resource_group_id').references(() => resourceGroups.id, {
			onDelete: 'restrict'
		})
	},
	(table) => [
		uniqueIndex('recipe_inputs_recipe_slot_uidx').on(table.recipeId, table.slotIndex),
		index('recipe_inputs_recipe_id_idx').on(table.recipeId),
		check(
			'recipe_inputs_slot_index_check',
			sql`${table.slotIndex} >= 0 AND ${table.slotIndex} <= 8`
		),
		check(
			'recipe_inputs_target_check',
			sql`(${table.resourceId} IS NOT NULL) <> (${table.resourceGroupId} IS NOT NULL)`
		)
	]
);

export const passSegments = pgTable(
	'pass_segments',
	{
		id: serial('id').primaryKey(),
		position: integer('position').notNull(),
		tokenCost: integer('token_cost').notNull().default(1),
		label: text('label'),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		index('pass_segments_position_idx').on(table.position),
		check('pass_segments_token_cost_check', sql`${table.tokenCost} >= 0`)
	]
);

export const passSegmentOptions = pgTable(
	'pass_segment_options',
	{
		id: serial('id').primaryKey(),
		segmentId: integer('segment_id')
			.notNull()
			.references(() => passSegments.id, { onDelete: 'cascade' }),
		kind: passOptionKindEnum('kind').notNull(),
		resourceId: integer('resource_id').references(() => resources.id, { onDelete: 'restrict' }),
		resourceGroupId: integer('resource_group_id').references(() => resourceGroups.id, {
			onDelete: 'restrict'
		}),
		quantity: integer('quantity').notNull().default(1),
		sortOrder: integer('sort_order').notNull().default(0)
	},
	(table) => [
		index('pass_segment_options_segment_id_idx').on(table.segmentId),
		check('pass_segment_options_quantity_check', sql`${table.quantity} > 0`),
		check(
			'pass_segment_options_kind_target_check',
			sql`(${table.kind} = 'resource' AND ${table.resourceId} IS NOT NULL AND ${table.resourceGroupId} IS NULL) OR (${table.kind} = 'resource_group' AND ${table.resourceGroupId} IS NOT NULL AND ${table.resourceId} IS NULL) OR (${table.kind} = 'tokens' AND ${table.resourceId} IS NULL AND ${table.resourceGroupId} IS NULL)`
		)
	]
);

export const userResources = pgTable(
	'user_resources',
	{
		userId: integer('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		resourceId: integer('resource_id')
			.notNull()
			.references(() => resources.id, { onDelete: 'restrict' }),
		quantity: integer('quantity').notNull().default(0),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		primaryKey({ columns: [table.userId, table.resourceId] }),
		check('user_resources_quantity_check', sql`${table.quantity} >= 0`)
	]
);

export const userPassClaims = pgTable(
	'user_pass_claims',
	{
		id: serial('id').primaryKey(),
		userId: integer('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		segmentId: integer('segment_id').references(() => passSegments.id, { onDelete: 'set null' }),
		optionId: integer('option_id').references(() => passSegmentOptions.id, {
			onDelete: 'set null'
		}),
		tokenCost: integer('token_cost').notNull(),
		grantedResourceId: integer('granted_resource_id').references(() => resources.id, {
			onDelete: 'set null'
		}),
		grantedQuantity: integer('granted_quantity').notNull().default(0),
		grantedTokens: integer('granted_tokens').notNull().default(0),
		unlockedAt: timestamp('unlocked_at', { withTimezone: true }).notNull().defaultNow(),
		claimedAt: timestamp('claimed_at', { withTimezone: true })
	},
	(table) => [
		index('user_pass_claims_user_id_idx').on(table.userId),
		uniqueIndex('user_pass_claims_user_segment_uidx').on(table.userId, table.segmentId)
	]
);

export const recipeCrafts = pgTable(
	'recipe_crafts',
	{
		id: serial('id').primaryKey(),
		userId: integer('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		recipeId: integer('recipe_id')
			.notNull()
			.references(() => recipes.id, { onDelete: 'restrict' }),
		consumedResources: jsonb('consumed_resources')
			.$type<Array<{ resourceId: number; quantity: number }>>()
			.notNull(),
		status: recipeCraftStatusEnum('status').notNull().default('pending'),
		notes: text('notes').notNull().default(''),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		index('recipe_crafts_user_id_idx').on(table.userId),
		index('recipe_crafts_recipe_id_idx').on(table.recipeId),
		index('recipe_crafts_status_idx').on(table.status)
	]
);

export const resourceRecycles = pgTable(
	'resource_recycles',
	{
		id: serial('id').primaryKey(),
		userId: integer('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		recycledResources: jsonb('recycled_resources')
			.$type<Array<{ resourceId: number; quantity: number; dollarValueCents: number }>>()
			.notNull(),
		totalDollarValueCents: integer('total_dollar_value_cents').notNull(),
		feePercent: integer('fee_percent').notNull().default(10),
		grantedTokens: integer('granted_tokens').notNull(),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		index('resource_recycles_user_id_idx').on(table.userId),
		check('resource_recycles_total_value_check', sql`${table.totalDollarValueCents} >= 0`),
		check(
			'resource_recycles_fee_percent_check',
			sql`${table.feePercent} >= 0 AND ${table.feePercent} <= 100`
		),
		check('resource_recycles_granted_tokens_check', sql`${table.grantedTokens} > 0`)
	]
);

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

export const minecraftWhitelistRemovals = pgTable('minecraft_whitelist_removals', {
	username: text('username').primaryKey(),
	removedAt: timestamp('removed_at', { withTimezone: true }).notNull().defaultNow()
});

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

export const hackatimeConnections = pgTable('hackatime_connections', {
	userId: integer('user_id')
		.primaryKey()
		.references(() => users.id, { onDelete: 'cascade' }),
	hackatimeUserId: integer('hackatime_user_id'),
	accessTokenEncrypted: text('access_token_encrypted').notNull(),
	scope: text('scope').notNull().default('profile read'),
	connectedAt: timestamp('connected_at', { withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

export const projects = pgTable(
	'projects',
	{
		id: serial('id').primaryKey(),
		userId: integer('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		name: text('name').notNull(),
		shortDescription: text('short_description').notNull().default(''),
		reviewerNote: text('reviewer_note').notNull().default(''),
		aiUsed: boolean('ai_used'),
		aiDeclaration: text('ai_declaration').notNull().default(''),
		repoUrl: text('repo_url').notNull().default(''),
		readmeUrl: text('readme_url').notNull().default(''),
		screenshotUrl: text('screenshot_url').notNull().default(''),
		demoVideoUrl: text('demo_video_url').notNull().default(''),
		bountyId: integer('bounty_id').references(() => bounties.id, { onDelete: 'set null' }),
		inGameCoords: text('in_game_coords').notNull().default(''),
		isTrial: boolean('is_trial').notNull().default(false),
		status: projectStatusEnum('status').notNull().default('draft'),
		submittedSeconds: integer('submitted_seconds'),
		submittedAt: timestamp('submitted_at', { withTimezone: true }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		index('projects_user_id_idx').on(table.userId),
		index('projects_status_idx').on(table.status),
		index('projects_bounty_id_idx').on(table.bountyId)
	]
);

export const projectHackatimeProjects = pgTable(
	'project_hackatime_projects',
	{
		id: serial('id').primaryKey(),
		projectId: integer('project_id')
			.notNull()
			.references(() => projects.id, { onDelete: 'cascade' }),
		userId: integer('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		hackatimeProjectName: text('hackatime_project_name').notNull(),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		uniqueIndex('project_hackatime_user_name_uidx').on(table.userId, table.hackatimeProjectName),
		index('project_hackatime_project_id_idx').on(table.projectId)
	]
);

export const adminAuditLogs = pgTable(
	'admin_audit_logs',
	{
		id: serial('id').primaryKey(),
		actorUserId: integer('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
		targetUserId: integer('target_user_id').references(() => users.id, { onDelete: 'set null' }),
		action: text('action').notNull(),
		summary: text('summary').notNull(),
		reason: text('reason'),
		metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		index('admin_audit_logs_created_at_idx').on(table.createdAt),
		index('admin_audit_logs_target_user_id_idx').on(table.targetUserId),
		index('admin_audit_logs_actor_user_id_idx').on(table.actorUserId),
		index('admin_audit_logs_action_idx').on(table.action)
	]
);

export const flags = pgTable('flags', {
	key: text('key').primaryKey(),
	enabled: boolean('enabled').notNull().default(false),
	description: text('description').notNull().default(''),
	updatedByUserId: integer('updated_by_user_id').references(() => users.id, {
		onDelete: 'set null'
	}),
	updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

export interface LlamaWeekStats {
	activeUsersCount: number;
	candidateResourceCount: number;
	unlockedRecipeResourceCount: number;
	regenerationNonce?: number;
}

export const llamaDealsWeeks = pgTable('llama_deals_weeks', {
	weekKey: text('week_key').primaryKey(),
	seed: text('seed').notNull(),
	stats: jsonb('stats').$type<LlamaWeekStats>().notNull().default({
		activeUsersCount: 0,
		candidateResourceCount: 0,
		unlockedRecipeResourceCount: 0
	}),
	generatedAt: timestamp('generated_at', { withTimezone: true }).notNull().defaultNow()
});

export const llamaWeeklyDeals = pgTable(
	'llama_weekly_deals',
	{
		id: serial('id').primaryKey(),
		weekKey: text('week_key')
			.notNull()
			.references(() => llamaDealsWeeks.weekKey, { onDelete: 'cascade' }),
		direction: llamaDealDirectionEnum('direction').notNull(),
		sortOrder: integer('sort_order').notNull(),
		resourceId: integer('resource_id')
			.notNull()
			.references(() => resources.id, { onDelete: 'restrict' }),
		quantity: integer('quantity').notNull(),
		llamaPrice: integer('llama_price').notNull(),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		uniqueIndex('llama_weekly_deals_week_dir_order_uidx').on(
			table.weekKey,
			table.direction,
			table.sortOrder
		),
		index('llama_weekly_deals_week_key_idx').on(table.weekKey),
		check('llama_weekly_deals_quantity_pos', sql`${table.quantity} > 0`),
		check('llama_weekly_deals_price_pos', sql`${table.llamaPrice} > 0`)
	]
);

export const userLlamaBalances = pgTable(
	'user_llama_balances',
	{
		userId: integer('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		weekKey: text('week_key').notNull(),
		balance: integer('balance').notNull().default(0),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		primaryKey({ columns: [table.userId, table.weekKey] }),
		check('user_llama_balances_non_negative', sql`${table.balance} >= 0`)
	]
);

export const llamaDealTrades = pgTable(
	'llama_deal_trades',
	{
		id: serial('id').primaryKey(),
		userId: integer('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		dealId: integer('deal_id')
			.notNull()
			.references(() => llamaWeeklyDeals.id, { onDelete: 'cascade' }),
		weekKey: text('week_key').notNull(),
		direction: llamaDealDirectionEnum('direction').notNull(),
		resourceId: integer('resource_id')
			.notNull()
			.references(() => resources.id, { onDelete: 'restrict' }),
		quantity: integer('quantity').notNull(),
		llamaDelta: integer('llama_delta').notNull(),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		index('llama_deal_trades_user_week_idx').on(table.userId, table.weekKey),
		index('llama_deal_trades_deal_id_idx').on(table.dealId)
	]
);

export const referralCodes = pgTable(
	'referral_codes',
	{
		id: serial('id').primaryKey(),
		userId: integer('user_id')
			.notNull()
			.unique()
			.references(() => users.id, { onDelete: 'cascade' }),
		code: text('code').notNull().unique(),
		active: boolean('active').notNull().default(true),
		deactivatedReason: text('deactivated_reason'),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [index('referral_codes_code_idx').on(table.code)]
);

export const referrals = pgTable(
	'referrals',
	{
		id: serial('id').primaryKey(),
		referrerUserId: integer('referrer_user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		referredUserId: integer('referred_user_id')
			.notNull()
			.unique()
			.references(() => users.id, { onDelete: 'cascade' }),
		referralCodeId: integer('referral_code_id')
			.notNull()
			.references(() => referralCodes.id, { onDelete: 'restrict' }),
		source: text('source').notNull().default('link'),
		status: referralStatusEnum('status').notNull().default('pending'),
		fraudReason: text('fraud_reason'),
		reviewedByUserId: integer('reviewed_by_user_id').references(() => users.id, {
			onDelete: 'set null'
		}),
		reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
		grantedAt: timestamp('granted_at', { withTimezone: true }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		index('referrals_referrer_user_id_idx').on(table.referrerUserId),
		index('referrals_status_idx').on(table.status),
		index('referrals_code_id_idx').on(table.referralCodeId),
		check('referrals_no_self_referral', sql`${table.referrerUserId} <> ${table.referredUserId}`)
	]
);
