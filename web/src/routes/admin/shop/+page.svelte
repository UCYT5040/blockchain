<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Badge, { type BadgeVariant } from '$lib/components/Badge.svelte';
	import Button from '$lib/components/Button.svelte';
	import CraftingGrid from '$lib/components/CraftingGrid.svelte';
	import LlamaCurrencyIcon from '$lib/components/icons/LlamaCurrencyIcon.svelte';
	import { computePassEconomics } from '$lib/passEconomics';
	import { resourceImages } from '$lib/resources.js';
	import type { RecipeGrid } from '$lib/server/db/recipes';
	import type {
		AdminPassOptionWithDetails,
		AdminPassSegmentWithOptions
	} from '$lib/server/db/shop';
	import { formatCentsUsd, formatCountdown } from '$lib/weekendShop';

	const { data, form } = $props();

	let weekendStatusVariant: BadgeVariant = $derived(
		data.weekendState.effectiveStatus === 'open'
			? 'success'
			: data.weekendState.effectiveStatus === 'countdown'
				? 'warning'
				: 'muted'
	);

	$effect(() => {
		if (
			form?.createdResourceGroup &&
			!data.resourceGroupsList.some((group) => group.id === form.createdResourceGroup.id)
		) {
			data.resourceGroupsList.push(form.createdResourceGroup);
		}
		if (
			form?.createdResource &&
			!data.resources.some((resource) => resource.id === form.createdResource.id)
		) {
			data.resources.push(form.createdResource);
		}
		if (
			form?.createdPassSegment &&
			!data.pass.some((segment) => segment.id === form.createdPassSegment.id)
		) {
			data.pass.push(form.createdPassSegment);
		}
		if (
			form?.createdRecipe &&
			!data.recipes.some((recipe) => recipe.id === form.createdRecipe.id)
		) {
			data.recipes.push(form.createdRecipe);
		}
	});

	let resourceGroupDollarValueCents = $state(0);
	let resourceGroupDollarValue = $derived(
		resourceGroupDollarValueCents ? resourceGroupDollarValueCents / 100 : 0
	);

	let overrideDollarValue = $state(false);
	let resourceDollarValueCents = $state(0);
	let resourceDollarValue = $derived(resourceDollarValueCents ? resourceDollarValueCents / 100 : 0);
	let selectedResourceGroupIdString = $state('');
	let selectedResourceGroupId = $derived(
		selectedResourceGroupIdString ? parseInt(selectedResourceGroupIdString) : null
	);
	let selectedImage = $state(resourceImages[0]);

	interface DraftPassOption {
		key: number;
		kind: 'resource' | 'resource_group' | 'tokens';
		resourceId: number | '';
		resourceGroupId: number | '';
		quantity: number;
	}

	let nextOptionKey = 1;
	function createDraftOption(): DraftPassOption {
		return {
			key: nextOptionKey++,
			kind: 'resource',
			resourceId: '',
			resourceGroupId: '',
			quantity: 1
		};
	}

	let draftTokenCost = $state(1);
	let draftOptions = $state<DraftPassOption[]>([createDraftOption()]);

	function addDraftOption(): void {
		draftOptions.push(createDraftOption());
	}

	function removeDraftOption(key: number): void {
		if (draftOptions.length <= 1) return;
		draftOptions = draftOptions.filter((opt) => opt.key !== key);
	}

	let serializedDraftOptions = $derived(
		JSON.stringify(
			draftOptions.map((opt) => {
				if (opt.kind === 'resource') {
					return {
						kind: 'resource',
						resourceId: opt.resourceId === '' ? null : Number(opt.resourceId),
						quantity: opt.quantity
					};
				}
				if (opt.kind === 'resource_group') {
					return {
						kind: 'resource_group',
						resourceGroupId: opt.resourceGroupId === '' ? null : Number(opt.resourceGroupId),
						quantity: opt.quantity
					};
				}
				return {
					kind: 'tokens',
					quantity: opt.quantity
				};
			})
		)
	);

	let passEconomics = $derived(computePassEconomics(data.pass, data.resources));

	let previewSegment = $derived.by<AdminPassSegmentWithOptions | null>(() => {
		if (!Number.isInteger(draftTokenCost) || draftTokenCost < 0 || draftOptions.length === 0) {
			return null;
		}

		const options: AdminPassOptionWithDetails[] = [];
		for (let idx = 0; idx < draftOptions.length; idx++) {
			const opt = draftOptions[idx];
			if (!Number.isInteger(opt.quantity) || opt.quantity <= 0) {
				return null;
			}

			if (opt.kind === 'resource') {
				if (opt.resourceId === '') return null;
				const resource = data.resources.find((r) => r.id === Number(opt.resourceId));
				if (!resource) return null;
				options.push({
					id: -(idx + 1),
					segmentId: -1,
					kind: 'resource',
					resourceId: resource.id,
					resourceGroupId: null,
					quantity: opt.quantity,
					sortOrder: idx,
					resource,
					resourceGroup: null
				});
			} else if (opt.kind === 'resource_group') {
				if (opt.resourceGroupId === '') return null;
				const resourceGroup = data.resourceGroupsList.find(
					(g) => g.id === Number(opt.resourceGroupId)
				);
				if (!resourceGroup) return null;
				options.push({
					id: -(idx + 1),
					segmentId: -1,
					kind: 'resource_group',
					resourceId: null,
					resourceGroupId: resourceGroup.id,
					quantity: opt.quantity,
					sortOrder: idx,
					resource: null,
					resourceGroup
				});
			} else {
				options.push({
					id: -(idx + 1),
					segmentId: -1,
					kind: 'tokens',
					resourceId: null,
					resourceGroupId: null,
					quantity: opt.quantity,
					sortOrder: idx,
					resource: null,
					resourceGroup: null
				});
			}
		}

		const now = new Date();
		return {
			id: -1,
			position: data.pass.length,
			tokenCost: draftTokenCost,
			label: null,
			createdAt: now,
			updatedAt: now,
			options
		};
	});

	let previewOverall = $derived(
		previewSegment
			? computePassEconomics([...data.pass, previewSegment], data.resources).overall
			: null
	);

	function formatDollarsPerHour(cents: number | null): string {
		return cents === null ? '—' : `$${(cents / 100).toFixed(2)}/h`;
	}

	let draftRecipeImage = $state('');
	let draftRecipeGrid = $state<RecipeGrid>([null, null, null, null, null, null, null, null, null]);
	let serializedDraftRecipeGrid = $derived(JSON.stringify(draftRecipeGrid));
</script>

<h1>Shop Management</h1>

<h2>Resource Groups</h2>

<table>
	<thead>
		<tr>
			<th>Name</th>
			<th>Description</th>
			<th>$</th>
			<th>Rarity</th>
		</tr>
	</thead>
	<tbody>
		{#each data.resourceGroupsList as resourceGroup (resourceGroup.id)}
			<tr>
				<td>{resourceGroup.name}</td>
				<td>{resourceGroup.description}</td>
				<td>${resourceGroup.dollarValueCents / 100}</td>
				<td>{resourceGroup.rarity}</td>
			</tr>
		{/each}
	</tbody>
</table>

<h3>Create Resource Group</h3>

<form action="?/createResourceGroup" method="POST" use:enhance>
	<label>
		Name
		<input type="text" name="name" required />
	</label>
	<label>
		Description
		<input type="text" name="description" required />
	</label>
	<label>
		Dollar Value (cents)
		<input
			type="number"
			name="dollarValueCents"
			required
			bind:value={resourceGroupDollarValueCents}
		/>
		<span><small>(that's ${resourceGroupDollarValue})</small></span>
	</label>
	<label>
		Rarity
		<select name="rarity" required>
			{#each data.rarityEnumValues as rarity (rarity)}
				<option value={rarity}>{rarity[0].toUpperCase() + rarity.slice(1)}</option>
			{/each}
		</select>
	</label>
	<Button type="submit">Create Resource Group</Button>
</form>

<h2>Resources</h2>

<table>
	<thead>
		<tr>
			<th>Image</th>
			<th>Name</th>
			<th>Description</th>
			<th>$</th>
			<th>Group</th>
		</tr>
	</thead>
	<tbody>
		{#each data.resources as resource (resource.id)}
			<tr>
				<td><img src={resource.image} alt={resource.name} /></td>
				<td>{resource.name}</td>
				<td>{resource.description}</td>
				<td>${(resource.dollarValueCentsOverride ?? resource.group.dollarValueCents) / 100}</td>
				<td
					>{resource.group.name}
					<small>({resource.group.rarity} / ${resource.group.dollarValueCents / 100})</small>
				</td>
			</tr>
		{/each}
	</tbody>
</table>

<h3>Create Resource</h3>

<form action="?/createResource" method="POST" use:enhance>
	<label>
		Image
		<select name="image" required bind:value={selectedImage}>
			{#each resourceImages as image (image)}
				<option value={image}>{image}</option>
			{/each}
		</select>
		<img src={selectedImage} alt="Selected" />
	</label>
	<label>
		Name
		<input type="text" name="name" required />
	</label>
	<label>
		Description
		<input type="text" name="description" required />
	</label>
	<label>
		<input type="checkbox" name="overrideDollarValue" bind:checked={overrideDollarValue} />
		Override Dollar Value
	</label>
	{#if overrideDollarValue}
		<label>
			Dollar Value Override (cents)
			<input
				type="number"
				name="dollarValueCentsOverride"
				required
				bind:value={resourceDollarValueCents}
			/>
			<span><small>(that's ${resourceDollarValue})</small></span>
		</label>
	{/if}
	<label>
		Group
		<select name="groupId" required bind:value={selectedResourceGroupIdString}>
			{#each data.resourceGroupsList as resourceGroup (resourceGroup.id)}
				<option value={resourceGroup.id}>{resourceGroup.name}</option>
			{/each}
		</select>
	</label>
	{#if selectedResourceGroupId}
		{@const selectedGroup = data.resourceGroupsList.find(
			(group) => group.id === selectedResourceGroupId
		)}
		{#if selectedGroup}
			<p>
				That's a {selectedGroup.rarity} resource group, and the default dollar value is ${selectedGroup.dollarValueCents /
					100}.
			</p>
		{/if}
	{/if}
	<Button type="submit">Create Resource</Button>
</form>

<h2>Resource Pass</h2>

{#if data.pass.length === 0}
	<p>No pass segments yet.</p>
{:else}
	<table>
		<thead>
			<tr>
				<th>Segment</th>
				<th>Spend ($/h)</th>
			</tr>
		</thead>
		<tbody>
			{#each data.pass as segment, index (segment.id)}
				{@const stats = passEconomics.bySegmentId[segment.id]}
				<tr>
					<td>
						<div class="segment-header">
							<strong>#{index + 1}</strong>
							{#if segment.label}
								<span>{segment.label}</span>
							{/if}
							<small>({segment.tokenCost} token{segment.tokenCost === 1 ? '' : 's'})</small>
						</div>
						<div class="segment-options">
							{#each segment.options as opt, optIndex (opt.id)}
								{#if optIndex > 0}
									<small class="option-or">OR</small>
								{/if}
								<div class="pass-option">
									{#if opt.kind === 'resource'}
										{#if opt.resource?.image}
											<img src={opt.resource.image} alt={opt.resource.name} class="inline-icon" />
										{/if}
										<span>
											{opt.quantity}x {opt.resource?.name ?? 'Unknown resource'}
										</span>
										<small>
											(${(
												((opt.resource?.effectiveDollarValueCents ?? 0) * opt.quantity) /
												100
											).toFixed(2)})
										</small>
									{:else if opt.kind === 'resource_group'}
										<span>
											{opt.quantity}x Any {opt.resourceGroup?.name ?? 'Unknown group'}
										</span>
										<small>
											({opt.resourceGroup?.rarity ?? 'unknown'} / ${(
												((opt.resourceGroup?.dollarValueCents ?? 0) * opt.quantity) /
												100
											).toFixed(2)})
										</small>
									{:else}
										<span>+{opt.quantity} token{opt.quantity === 1 ? '' : 's'}</span>
									{/if}
								</div>
							{/each}
						</div>
					</td>
					<td>
						{#if stats}
							<div class="spend-stack">
								<span>Max: {formatDollarsPerHour(stats.maxCentsPerToken)}</span>
								<span>Min: {formatDollarsPerHour(stats.minCentsPerToken)}</span>
								<span>Avg: {formatDollarsPerHour(stats.avgCentsPerToken)}</span>
								{#if stats.pendingTokensNeeded > 0}
									<small>
										Waiting on {stats.pendingTokensNeeded} more token{stats.pendingTokensNeeded ===
										1
											? ''
											: 's'} of segments
									</small>
								{/if}
							</div>
						{/if}
					</td>
				</tr>
			{/each}
		</tbody>
		{#if passEconomics.overall}
			<tfoot>
				<tr>
					<td><strong>Overall</strong></td>
					<td>
						<div class="spend-stack">
							<span>Max: {formatDollarsPerHour(passEconomics.overall.maxCentsPerToken)}</span>
							<span>Min: {formatDollarsPerHour(passEconomics.overall.minCentsPerToken)}</span>
							<span>Avg: {formatDollarsPerHour(passEconomics.overall.avgCentsPerToken)}</span>
							{#if passEconomics.overall.pendingTokensNeeded > 0}
								<small>
									Waiting on {passEconomics.overall.pendingTokensNeeded} more token{passEconomics
										.overall.pendingTokensNeeded === 1
										? ''
										: 's'} of segments
								</small>
							{/if}
						</div>
					</td>
				</tr>
			</tfoot>
		{/if}
	</table>
{/if}

<h3>Add Pass Segment</h3>

{#if form?.passError}
	<p class="error">{form.passError}</p>
{/if}

<form
	action="?/createPassSegment"
	method="POST"
	use:enhance={() => {
		return async ({ result, update }) => {
			await update();
			if (result.type === 'success') {
				draftTokenCost = 1;
				draftOptions = [createDraftOption()];
			}
		};
	}}
>
	<label>
		Label (optional)
		<input type="text" name="label" />
	</label>
	<label>
		Token Cost
		<input type="number" name="tokenCost" min="0" required bind:value={draftTokenCost} />
	</label>

	<div class="draft-options">
		{#each draftOptions as opt, idx (opt.key)}
			<div class="draft-option-row surface-deep">
				<strong>Option {idx + 1}</strong>
				<label>
					Type
					<select bind:value={opt.kind}>
						<option value="resource">Resource</option>
						<option value="resource_group">Resource Group</option>
						<option value="tokens">Tokens</option>
					</select>
				</label>

				{#if opt.kind === 'resource'}
					<label>
						Resource
						<select required bind:value={opt.resourceId}>
							<option value="" disabled>Select resource</option>
							{#each data.resources as resource (resource.id)}
								<option value={resource.id}>
									{resource.name} (${(resource.effectiveDollarValueCents / 100).toFixed(2)})
								</option>
							{/each}
						</select>
					</label>
				{:else if opt.kind === 'resource_group'}
					<label>
						Resource Group
						<select required bind:value={opt.resourceGroupId}>
							<option value="" disabled>Select resource group</option>
							{#each data.resourceGroupsList as group (group.id)}
								<option value={group.id}>
									{group.name} ({group.rarity} / ${(group.dollarValueCents / 100).toFixed(2)})
								</option>
							{/each}
						</select>
					</label>
				{/if}

				<label>
					Quantity
					<input type="number" min="1" required bind:value={opt.quantity} />
				</label>

				{#if draftOptions.length > 1}
					<Button
						type="button"
						size="sm"
						variant="danger"
						onclick={() => removeDraftOption(opt.key)}
					>
						Remove
					</Button>
				{/if}
			</div>
		{/each}

		<Button type="button" size="sm" onclick={addDraftOption}>+ Add Option</Button>
	</div>

	<input type="hidden" name="options" value={serializedDraftOptions} />

	<div class="spend-preview surface-deep">
		{#if previewOverall}
			<strong>Preview overall spend:</strong>
			<span>
				Max: {formatDollarsPerHour(previewOverall.maxCentsPerToken)} | Min: {formatDollarsPerHour(
					previewOverall.minCentsPerToken
				)} | Avg: {formatDollarsPerHour(previewOverall.avgCentsPerToken)}
			</span>
			{#if previewOverall.pendingTokensNeeded > 0}
				<small>
					Waiting on {previewOverall.pendingTokensNeeded} more token{previewOverall.pendingTokensNeeded ===
					1
						? ''
						: 's'} of segments
				</small>
			{/if}
		{:else}
			<small>Complete option selections to preview spend.</small>
		{/if}
	</div>

	<Button type="submit">Add Segment</Button>
</form>

<h2>Recipes</h2>

{#if data.recipes.length === 0}
	<p>No recipes yet.</p>
{:else}
	<table>
		<thead>
			<tr>
				<th>Image</th>
				<th>Item</th>
				<th>Description</th>
				<th>Status</th>
				<th>Grid</th>
			</tr>
		</thead>
		<tbody>
			{#each data.recipes as recipe (recipe.id)}
				<tr>
					<td>
						{#if recipe.image}
							<img src={recipe.image} alt={recipe.item} />
						{/if}
					</td>
					<td>{recipe.item}</td>
					<td>{recipe.description}</td>
					<td>{recipe.unlocked ? 'Unlocked' : 'Locked'}</td>
					<td>
						<CraftingGrid
							slots={recipe.grid}
							resources={data.resources}
							resourceGroups={data.resourceGroupsList}
							allowGroups={true}
							readonly={true}
							size="sm"
						/>
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/if}

<h3>Create Recipe</h3>

{#if form?.recipeError}
	<p class="error">{form.recipeError}</p>
{/if}

<form
	action="?/createRecipe"
	method="POST"
	use:enhance={() => {
		return async ({ result, update }) => {
			await update();
			if (result.type === 'success') {
				draftRecipeImage = '';
				draftRecipeGrid = [null, null, null, null, null, null, null, null, null];
			}
		};
	}}
>
	<label>
		Item Name
		<input type="text" name="item" required />
	</label>
	<label>
		Description
		<input type="text" name="description" required />
	</label>
	<label>
		Image URL
		<input
			type="text"
			name="image"
			required
			placeholder="https://cdn.hackclub.com/..."
			bind:value={draftRecipeImage}
		/>
		{#if draftRecipeImage.trim()}
			<img src={draftRecipeImage.trim()} alt="Recipe preview" class="recipe-preview-img" />
		{/if}
	</label>
	<label>
		Sort Order
		<input type="number" name="sortOrder" value="0" />
	</label>
	<label>
		<input type="checkbox" name="unlocked" />
		Unlocked immediately
	</label>

	<div class="recipe-grid-field">
		<span>Crafting Grid (3&times;3 — click slots to assign resources or groups)</span>
		<CraftingGrid
			bind:slots={draftRecipeGrid}
			resources={data.resources}
			resourceGroups={data.resourceGroupsList}
			allowGroups={true}
		/>
	</div>

	<input type="hidden" name="grid" value={serializedDraftRecipeGrid} />
	<Button type="submit">Create Recipe</Button>
</form>

<div class="llama-section-header">
	<div>
		<h2>Weekend Llama Shop ({data.llamaDeals.weekKey})</h2>
		<p class="muted">
			Flag control: <a href={resolve('/admin/flags')}>Manage flags &rarr;</a>
		</p>
	</div>
	<div class="llama-header-actions">
		<Badge variant={weekendStatusVariant} size="md">{data.weekendState.effectiveStatus}</Badge>
		<form method="POST" action="?/regenerateLlamaDeals" use:enhance class="inline-action-form">
			<Button type="submit" size="sm" variant="gold">Regenerate Deals</Button>
		</form>
	</div>
</div>

{#if form?.llamaMessage}
	<p class="text-success">{form.llamaMessage}</p>
{/if}

<section class="surface llama-status-card">
	<p class="muted">
		Time window: <strong>{data.weekendState.isOpen ? 'OPEN' : 'CLOSED'}</strong>
		&middot; Flag enabled: <strong>{data.weekendState.flagEnabled ? 'ON' : 'OFF'}</strong>
		&middot; Force open: <strong>{data.weekendState.forceOpen ? 'ON' : 'OFF'}</strong>
	</p>
	<p class="muted">
		{#if data.weekendState.isOpen}
			Closes in {formatCountdown(data.weekendState.msUntilClose)} ({new Date(
				data.weekendState.closesAt
			).toUTCString()})
		{:else}
			Next open in {formatCountdown(data.weekendState.msUntilOpen)} ({new Date(
				data.weekendState.nextOpenAt
			).toUTCString()})
		{/if}
		&middot; Window: Sat 00:00 UTC+14 (Fri 10:00 UTC) &ndash; Sun 24:00 UTC-12 (Mon 12:00 UTC)
	</p>
	<p class="muted">
		Seed: <code>{data.llamaDeals.seed}</code> &middot; Active players:
		{data.llamaDeals.stats.activeUsersCount} &middot; Eligible resources:
		{data.llamaDeals.stats.candidateResourceCount} &middot; In unlocked recipes:
		{data.llamaDeals.stats.unlockedRecipeResourceCount}
	</p>
</section>

<h3>Give Us (Players Sell Items)</h3>
{#if data.llamaDeals.inDeals.length === 0}
	<p class="muted">No deals generated (add resources with positive dollar values first).</p>
{:else}
	<table>
		<thead>
			<tr>
				<th>Resource</th>
				<th>Qty</th>
				<th>Item Value</th>
				<th>Payout</th>
				<th>Net Diff (Player)</th>
			</tr>
		</thead>
		<tbody>
			{#each data.llamaDeals.inDeals as deal (deal.id)}
				<tr>
					<td class="llama-cell">
						{#if deal.resource.image}
							<img src={deal.resource.image} alt={deal.resource.name} class="inline-icon" />
						{/if}
						<span>{deal.resource.name} <small>({deal.resource.rarity})</small></span>
					</td>
					<td>{deal.quantity}x</td>
					<td>{formatCentsUsd(deal.itemTotalCents)}</td>
					<td class="llama-cell">
						<LlamaCurrencyIcon size={16} />
						<span>{deal.llamaPrice}</span>
						<small>({formatCentsUsd(deal.llamaTotalCents)})</small>
					</td>
					<td>
						<Badge
							variant={deal.playerDiffCents >= -50 && deal.playerDiffCents <= 25
								? 'success'
								: 'danger'}
						>
							{deal.playerDiffCents >= 0 ? '+' : ''}{formatCentsUsd(deal.playerDiffCents)}
						</Badge>
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/if}

<h3>You Get (Players Buy Items)</h3>
{#if data.llamaDeals.outDeals.length === 0}
	<p class="muted">No deals generated.</p>
{:else}
	<table>
		<thead>
			<tr>
				<th>Resource</th>
				<th>Qty</th>
				<th>Cost</th>
				<th>Item Value</th>
				<th>Net Diff (Player)</th>
			</tr>
		</thead>
		<tbody>
			{#each data.llamaDeals.outDeals as deal (deal.id)}
				<tr>
					<td class="llama-cell">
						{#if deal.resource.image}
							<img src={deal.resource.image} alt={deal.resource.name} class="inline-icon" />
						{/if}
						<span>{deal.resource.name} <small>({deal.resource.rarity})</small></span>
					</td>
					<td>{deal.quantity}x</td>
					<td class="llama-cell">
						<LlamaCurrencyIcon size={16} />
						<span>{deal.llamaPrice}</span>
						<small>({formatCentsUsd(deal.llamaTotalCents)})</small>
					</td>
					<td>{formatCentsUsd(deal.itemTotalCents)}</td>
					<td>
						<Badge
							variant={deal.playerDiffCents >= -50 && deal.playerDiffCents <= 25
								? 'success'
								: 'danger'}
						>
							{deal.playerDiffCents >= 0 ? '+' : ''}{formatCentsUsd(deal.playerDiffCents)}
						</Badge>
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/if}

<style>
	.segment-header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem;
		margin-bottom: 0.4rem;
	}

	.segment-options {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.pass-option {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem;
	}

	.inline-icon {
		width: 1.5rem;
		height: 1.5rem;
	}

	.option-or {
		font-weight: 600;
	}

	.spend-stack {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}

	.draft-options {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.75rem;
		width: 100%;
	}

	.draft-option-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem;
		padding: 0.75rem;
		width: 100%;
		box-sizing: border-box;
	}

	.spend-preview {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
		padding: 0.6rem 0.75rem;
	}

	.recipe-grid-field {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.5rem;
	}

	.recipe-preview-img {
		max-width: 4rem;
		max-height: 4rem;
		object-fit: contain;
		image-rendering: pixelated;
	}

	.error {
		color: var(--color-error);
	}

	.llama-section-header {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		margin-top: 2rem;
	}

	.llama-section-header h2 {
		margin: 0;
		border-bottom: none;
		padding-bottom: 0;
	}

	.llama-header-actions {
		display: flex;
		align-items: center;
		gap: 0.65rem;
	}

	form.inline-action-form {
		display: inline-flex;
		flex-direction: row;
		margin: 0;
		padding: 0;
		background: transparent;
		border: none;
	}

	.llama-status-card {
		padding: 0.9rem 1.1rem;
		margin-bottom: 1rem;
	}

	.llama-cell {
		display: flex;
		align-items: center;
		gap: 0.45rem;
	}
</style>
