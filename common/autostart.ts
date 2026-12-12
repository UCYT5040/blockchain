export interface AutostartListResponse {
	computerIds: number[];
	maxComputers: number;
}

export interface AutostartUpdateRequest {
	clientId: string;
	computerId: number;
}

export type AutostartActionResult =
	| {
			success: true;
			computerIds: number[];
			maxComputers: number;
	  }
	| {
			success: false;
			error: string;
	  };
