export interface PairingStartRequest {
	computerId?: number;
	label?: string | null;
}

export interface PairingStartResponse {
	code: string;
	claimToken: string;
	expiresInSeconds: number;
}

export interface PairingPollRequest {
	claimToken: string;
}

export type PairingPollResponse =
	| { status: 'pending' }
	| { status: 'expired' }
	| {
			status: 'approved';
			clientId: string;
			masterKey: string;
	  };
