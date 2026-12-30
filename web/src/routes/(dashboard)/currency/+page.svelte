<script lang="ts">
	import PixelWindow from '$lib/components/PixelWindow.svelte';

	const { data } = $props();
</script>

<main>
	<h1>Currency</h1>

	<PixelWindow>
		<p>Your balance: <strong>{data.balance}</strong></p>

		{#if data.transactions && data.transactions.length > 0}
			<table>
				<thead>
					<tr>
						<th>Transaction ID</th>
						<th>Note</th>
						<th>From</th>
						<th>To</th>
						<th>Amount</th>
						<th>Authorization</th>
					</tr>
				</thead>
				<tbody>
					{#each data.transactions as transaction (transaction.transactionId)}
						{@const authStatus = transaction.needsAuth
							? transaction.processed
								? transaction.authorized
									? 'Authorized'
									: 'Denied'
								: transaction.authorized
									? 'Authorized; Pending'
									: 'Pending Authorization'
							: 'Consented'}
						<tr>
							<td>{transaction.transactionId}</td>
							<td>{transaction.note || 'No note'}</td>
							<td>{transaction.fromName ?? 'Unknown'}</td>
							<td>{transaction.toName ?? 'Unknown'}</td>
							<td>{transaction.amount}</td>
							<td>{authStatus}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{:else}
			<p class="empty-state">You haven't made any transactions</p>
		{/if}

		<details>
			<summary>How do transactions work?</summary>
			<p>Transactions are simply the transfer of currency from one person to another.</p>
			<p>
				<strong>Consented Transactions</strong>: When you send money from yourself to another
				person. The transaction is immediately processed.
			</p>
			<p>
				<strong>Unconsented Transactions</strong>: When you request money from another person. The
				transaction is processed once the other person approves it and you then request processing.
			</p>
			<p>
				<strong>Declined Transactions:</strong> Balances are only checked upon processing. This means
				a transaction could still decline even if both parties approved it.
			</p>
		</details>
	</PixelWindow>
</main>

<style>
	h1 {
		margin: 0;
		font-size: 1.5rem;
	}

	table {
		margin-bottom: 1rem;
	}

	.empty-state {
		color: var(--color-muted);
	}
</style>
