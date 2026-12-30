<script lang="ts">
	let {
		unlocked,
		grayN,
		name,
		image
	}: {
		unlocked: boolean;
		grayN?: number;
		name?: string;
		image?: string;
	} = $props();
</script>

<div
	style="filter: grayscale({Math.min((grayN ?? 0) * 10, 100)}%); opacity: {100 -
		Math.min((grayN ?? 0) * 10, 50)}%;"
	class="recipe"
>
	{#if unlocked && image}
		<img src={image} alt={name} />
	{:else}
		<img src="/recipes/knowledge_book.gif" alt={unlocked ? 'Recipe icon' : 'Locked recipe icon'} />
	{/if}
	<div class="name">
		{#if name}
			<span>{name}</span>
		{:else}
			<span>???</span>
		{/if}
		{#if !unlocked}
			<span><small>(locked)</small></span>
		{/if}
	</div>
</div>

<style>
	img {
		max-width: 4rem;
	}

	.recipe {
		background-color: var(--color-gold-bright);
		padding: 0.5rem;

		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: space-evenly;

		width: 8rem;

		color: black;
	}

	.name {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.05rem;
	}
</style>
