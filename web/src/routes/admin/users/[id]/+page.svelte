<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Badge, { type BadgeVariant } from '$lib/components/Badge.svelte';
	import Button from '$lib/components/Button.svelte';
	import CurrencyIcon from '$lib/components/icons/CurrencyIcon.svelte';
	import TokenIcon from '$lib/components/icons/TokenIcon.svelte';

	const { data, form } = $props();

	let isViewingSelf = $derived(data.targetUser.id === data.adminUser.id);
	let newMinecraftUsername = $state('');

	function getAuditBadgeVariant(action: string): BadgeVariant {
		if (action === 'user.ban') return 'danger';
		if (action === 'user.unban') return 'success';
		if (
			action === 'user.tokens_adjusted' ||
			action === 'user.currency_adjusted' ||
			action === 'user.resource_adjusted'
		) {
			return 'warning';
		}
		if (action.startsWith('shop.') || action === 'bounty.completed') return 'accent';
		return 'default';
	}
</script>

<p class="back-link"><a href={resolve('/admin/users')}>&larr; All Users</a></p>

<div class="user-header">
	<div>
		<h1>{data.targetUser.name ?? data.targetUser.slackId}</h1>
		<p class="subline">
			User #{data.targetUser.id} &middot; Slack ID <code>{data.targetUser.slackId}</code>
			{#if isViewingSelf}
				&middot; <Badge variant="accent">You</Badge>
			{/if}
		</p>
	</div>
	<div class="badges">
		{#if data.targetUser.isAdmin}
			<Badge variant="accent" size="md">Admin</Badge>
		{/if}
		{#if data.targetUser.banned}
			<Badge variant="danger" size="md">Banned</Badge>
		{/if}
		<Badge variant={data.targetUser.isTrial ? 'warning' : 'muted'} size="md">
			{data.targetUser.isTrial ? 'Trial' : 'Minecraft'}
		</Badge>
		{#if !data.targetUser.yswsEligible}
			<Badge variant="warning" size="md">Not YSWS-eligible</Badge>
		{/if}
	</div>
</div>

<h2>Profile Summary</h2>
<dl class="profile-grid surface">
	<div>
		<dt>Email</dt>
		<dd>{data.targetUser.email ?? '—'}</dd>
	</div>
	<div>
		<dt>Verification Status</dt>
		<dd>{data.targetUser.verificationStatus ?? 'Unknown'}</dd>
	</div>
	<div>
		<dt>Completed Intro</dt>
		<dd>{data.targetUser.completedIntro ? 'Yes' : 'No'}</dd>
	</div>
	<div>
		<dt>Hackatime</dt>
		<dd>
			{#if data.hackatimeConnected}
				Connected{#if data.hackatimeUserId}
					(ID: <code>{data.hackatimeUserId}</code>){/if}
			{:else}
				Not connected
			{/if}
		</dd>
	</div>
	<div>
		<dt>Computers</dt>
		<dd>{data.computerCount}</dd>
	</div>
	<div>
		<dt>Projects</dt>
		<dd>{data.projectCount}</dd>
	</div>
	<div>
		<dt>Joined</dt>
		<dd>{new Date(data.targetUser.createdAt).toLocaleString()}</dd>
	</div>
	<div>
		<dt>Updated</dt>
		<dd>{new Date(data.targetUser.updatedAt).toLocaleString()}</dd>
	</div>
</dl>

<h2>Balances</h2>
<div class="two-col">
	<form method="POST" action="?/adjustTokens" use:enhance class="panel-form">
		<div class="balance-heading">
			<h3>Tokens</h3>
			<span class="balance-pill"><TokenIcon /> <strong>{data.targetUser.tokens}</strong></span>
		</div>
		<label>
			Delta (+/- integer)
			<input type="number" name="delta" step="1" required placeholder="e.g. 5 or -5" />
		</label>
		<label>
			Reason (optional)
			<input type="text" name="reason" placeholder="Why are you adjusting tokens?" />
		</label>
		<Button type="submit" variant="primary" size="sm">Apply Token Adjustment</Button>
		{#if form?.tokensSuccess}
			<p class="success">{form.tokensSuccess}</p>
		{/if}
		{#if form?.tokensError}
			<p class="error">{form.tokensError}</p>
		{/if}
	</form>

	<form method="POST" action="?/adjustCurrency" use:enhance class="panel-form">
		<div class="balance-heading">
			<h3>Currency</h3>
			<span class="balance-pill"><CurrencyIcon /> <strong>{data.targetUser.currency}</strong></span>
		</div>
		<label>
			Delta (+/- integer)
			<input type="number" name="delta" step="1" required placeholder="e.g. 10 or -10" />
		</label>
		<label>
			Reason (optional)
			<input type="text" name="reason" placeholder="Why are you adjusting currency?" />
		</label>
		<Button type="submit" variant="primary" size="sm">Apply Currency Adjustment</Button>
		{#if form?.currencySuccess}
			<p class="success">{form.currencySuccess}</p>
		{/if}
		{#if form?.currencyError}
			<p class="error">{form.currencyError}</p>
		{/if}
	</form>
</div>

<h2>Account Flags</h2>
<form method="POST" action="?/updateFlags" use:enhance>
	{#if isViewingSelf && data.targetUser.isAdmin}
		<input type="hidden" name="isAdmin" value="on" />
	{/if}
	<label>
		<input
			type="checkbox"
			name="isAdmin"
			checked={data.targetUser.isAdmin}
			disabled={isViewingSelf && data.targetUser.isAdmin}
		/>
		<span>Admin</span>
		{#if isViewingSelf && data.targetUser.isAdmin}
			<small>(cannot remove your own admin access)</small>
		{/if}
	</label>
	<label>
		<input type="checkbox" name="isTrial" checked={data.targetUser.isTrial} />
		<span>Trial Mode</span>
	</label>
	<label>
		<input type="checkbox" name="yswsEligible" checked={data.targetUser.yswsEligible} />
		<span>YSWS Eligible</span>
		<small>(note: synced from Hack Club on the user&rsquo;s next OAuth login)</small>
	</label>
	<label>
		Reason (optional)
		<input type="text" name="reason" placeholder="Why are flags changing?" />
	</label>
	<Button type="submit" variant="primary" size="sm">Save Flags</Button>
	{#if form?.flagsSuccess}
		<p class="success">{form.flagsSuccess}</p>
	{/if}
	{#if form?.flagsError}
		<p class="error">{form.flagsError}</p>
	{/if}
</form>

<h2>Ban Status</h2>
{#if data.targetUser.banned}
	<form method="POST" action="?/unbanUser" use:enhance class="ban-panel">
		<p class="error">
			This user is currently banned.{#if data.targetUser.banReason}
				Reason: <strong>{data.targetUser.banReason}</strong>
			{/if}
		</p>
		<label>
			Unban reason (optional)
			<input type="text" name="reason" placeholder="Reason for unbanning" />
		</label>
		<Button type="submit" variant="accent" size="sm">Unban User</Button>
		{#if form?.banSuccess}
			<p class="success">{form.banSuccess}</p>
		{/if}
		{#if form?.banError}
			<p class="error">{form.banError}</p>
		{/if}
	</form>
{:else}
	<form method="POST" action="?/banUser" use:enhance>
		{#if isViewingSelf}
			<p class="muted">You cannot ban your own account.</p>
		{:else}
			<label>
				Ban reason (optional)
				<input type="text" name="banReason" placeholder="Shown to user / on Minecraft ban" />
			</label>
			<Button type="submit" variant="danger" size="sm">Ban User</Button>
		{/if}
		{#if form?.banSuccess}
			<p class="success">{form.banSuccess}</p>
		{/if}
		{#if form?.banError}
			<p class="error">{form.banError}</p>
		{/if}
	</form>
{/if}

<h2>Linked Minecraft Accounts ({data.minecraftAccounts.length} / {data.maxMinecraftAccounts})</h2>
{#if data.minecraftAccounts.length === 0}
	<p class="muted">No Minecraft accounts linked.</p>
{:else}
	<table>
		<thead>
			<tr>
				<th>Username</th>
				<th>Linked At</th>
				<th>Actions</th>
			</tr>
		</thead>
		<tbody>
			{#each data.minecraftAccounts as mc (mc.id)}
				<tr>
					<td><code>{mc.username}</code></td>
					<td>{new Date(mc.createdAt).toLocaleString()}</td>
					<td>
						<form method="POST" action="?/removeMinecraftAccount" use:enhance class="inline-form">
							<input type="hidden" name="accountId" value={mc.id} />
							<input type="text" name="reason" placeholder="Reason (optional)" />
							<Button type="submit" variant="danger" size="sm">Remove</Button>
						</form>
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/if}

{#if data.minecraftAccounts.length < data.maxMinecraftAccounts}
	<form
		method="POST"
		action="?/addMinecraftAccount"
		use:enhance={() => {
			return async ({ result, update }) => {
				if (result.type === 'success') {
					newMinecraftUsername = '';
				}
				await update();
			};
		}}
	>
		<label>
			Minecraft Username
			<input
				type="text"
				name="username"
				bind:value={newMinecraftUsername}
				placeholder="Steve"
				maxlength="16"
				required
			/>
		</label>
		<label>
			Reason (optional)
			<input type="text" name="reason" placeholder="Why are you linking this account?" />
		</label>
		<Button type="submit" variant="accent" size="sm">Add Minecraft Account</Button>
	</form>
{:else}
	<p class="muted">
		User has reached the limit of {data.maxMinecraftAccounts} linked Minecraft accounts.
	</p>
{/if}

{#if form?.minecraftSuccess}
	<p class="success">{form.minecraftSuccess}</p>
{/if}
{#if form?.minecraftError}
	<p class="error">{form.minecraftError}</p>
{/if}

<h2>Shop Inventory</h2>
{#if data.inventory.length === 0}
	<p class="muted">User owns no shop resources.</p>
{:else}
	<table>
		<thead>
			<tr>
				<th>Item</th>
				<th>Rarity</th>
				<th>Quantity</th>
				<th>Quick Adjust</th>
			</tr>
		</thead>
		<tbody>
			{#each data.inventory as item (item.resourceId)}
				<tr>
					<td>
						<div class="resource-cell">
							{#if item.resource.image}
								<img src={item.resource.image} alt={item.resource.name} />
							{/if}
							<span>{item.resource.name}</span>
						</div>
					</td>
					<td>{item.resource.group.rarity}</td>
					<td><strong>{item.quantity}</strong></td>
					<td>
						<div class="quick-adjust">
							<form method="POST" action="?/adjustResource" use:enhance class="inline-form">
								<input type="hidden" name="resourceId" value={item.resourceId} />
								<input type="hidden" name="delta" value="-1" />
								<Button type="submit" variant="danger" size="sm">-1</Button>
							</form>
							<form method="POST" action="?/adjustResource" use:enhance class="inline-form">
								<input type="hidden" name="resourceId" value={item.resourceId} />
								<input type="hidden" name="delta" value="1" />
								<Button type="submit" variant="accent" size="sm">+1</Button>
							</form>
						</div>
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/if}

<form method="POST" action="?/adjustResource" use:enhance>
	<h3>Adjust Resource Quantity</h3>
	<label>
		Resource
		<select name="resourceId" required>
			<option value="" disabled selected>Select resource</option>
			{#each data.allResources as res (res.id)}
				<option value={res.id}>{res.name} ({res.rarity})</option>
			{/each}
		</select>
	</label>
	<label>
		Delta (+/- integer)
		<input type="number" name="delta" step="1" required placeholder="e.g. 2 or -1" />
	</label>
	<label>
		Reason (optional)
		<input type="text" name="reason" placeholder="Why are you adjusting inventory?" />
	</label>
	<Button type="submit" variant="primary" size="sm">Apply Resource Adjustment</Button>
	{#if form?.inventorySuccess}
		<p class="success">{form.inventorySuccess}</p>
	{/if}
	{#if form?.inventoryError}
		<p class="error">{form.inventoryError}</p>
	{/if}
</form>

<div class="audit-header">
	<h2>Recent Audit Log ({data.auditTotal})</h2>
	<Button href={`${resolve('/admin/audit')}?targetUserId=${data.targetUser.id}`} size="sm">
		View Full History
	</Button>
</div>

{#if data.auditLogs.length === 0}
	<p class="muted">No admin actions recorded for this user yet.</p>
{:else}
	<table>
		<thead>
			<tr>
				<th>Time</th>
				<th>Admin</th>
				<th>Action</th>
				<th>Summary</th>
				<th>Reason</th>
			</tr>
		</thead>
		<tbody>
			{#each data.auditLogs as entry (entry.id)}
				<tr>
					<td>{new Date(entry.createdAt).toLocaleString()}</td>
					<td>
						{#if entry.actor}
							<a href={resolve('/admin/users/[id]', { id: String(entry.actor.id) })}>
								{entry.actor.name ?? entry.actor.slackId}
							</a>
						{:else}
							<small>—</small>
						{/if}
					</td>
					<td><Badge variant={getAuditBadgeVariant(entry.action)}>{entry.action}</Badge></td>
					<td>{entry.summary}</td>
					<td>{entry.reason ?? '—'}</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/if}

<style>
	.back-link {
		margin: 0 0 0.5rem;
	}

	.user-header {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: flex-start;
		gap: 0.75rem;
		border-bottom: 1px solid var(--surface-border);
		padding-bottom: 0.75rem;
		margin-bottom: 1rem;
	}

	.user-header h1 {
		margin: 0;
		border-bottom: none;
		padding-bottom: 0;
	}

	.subline,
	.muted {
		color: var(--color-muted);
	}

	.badges {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}

	.profile-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
		gap: 0.75rem 1.25rem;
		padding: 1rem;
		margin: 0.5rem 0 1.5rem;
	}

	.profile-grid dt {
		color: var(--color-muted);
		font-size: 0.85rem;
	}

	.profile-grid dd {
		margin: 0.15rem 0 0;
	}

	.two-col {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(19rem, 1fr));
		gap: 1rem;
	}

	.panel-form {
		margin: 0;
	}

	.balance-heading {
		width: 100%;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.5rem;
	}

	.balance-heading h3 {
		margin: 0;
	}

	.balance-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		font-family: 'Mojangles', sans-serif;
		font-size: 1.1rem;
	}

	.ban-panel {
		border-color: var(--color-error);
	}

	form.inline-form {
		display: inline-flex;
		flex-direction: row;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem;
		margin: 0;
		padding: 0;
		background: transparent;
		border: none;
	}

	.resource-cell,
	.quick-adjust {
		display: flex;
		align-items: center;
		gap: 0.45rem;
	}

	.audit-header {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		margin-top: 2rem;
	}

	.audit-header h2 {
		margin: 0;
		border-bottom: none;
		padding-bottom: 0;
	}

	.success {
		color: var(--color-success);
	}

	.error {
		color: var(--color-error);
	}
</style>
