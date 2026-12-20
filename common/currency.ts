export interface CurrencyTransaction {
	transactionId: string;
	note: string;
	fromName: string | null;
	toName: string | null;
	fromSlackId: string;
	toSlackId: string;
	amount: number;
	needsAuth: boolean;
	authorized: boolean;
	processed: boolean;
	createdAt: string;
}

export interface Currency {
	transactionId: string;
	note: string;
	fromId: number;
	toId: number;
	amount: number;
	needsAuth: boolean;
	authorized: boolean;
	processed: boolean;
}

export interface CurrencyListResponse {
	balance: number;
	transactions: CurrencyTransaction[];
}

export interface NewCurrencyRequest {
	fromClientId: string;
	toClientId: string;
	amount: number;
	createdBy: string;
	note: string;
}

export interface AuthorizeCurrencyRequest {
	clientId: string;
}

export interface ProcessCurrencyRequest {
	clientId: string;
}

export type ProcessCurrencyResult =
	| {
			success: true;
			transactionId?: string;
	  }
	| {
			success: false;
			error: string;
	  };

export interface CurrencySuccessResponse {
	success: true;
	transactionId?: string;
}

export interface CurrencyErrorResponse {
	error: string;
}

export type CurrencyActionResult = ProcessCurrencyResult | CurrencyErrorResponse;
