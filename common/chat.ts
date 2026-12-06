export interface ChatBridgeMessage {
	id: number;
	author: string;
	content: string;
	createdAt: string;
}

export interface ChatPollResponse {
	cursor: number;
	messages: ChatBridgeMessage[];
}

export interface ChatSendRequest {
	username: string;
	uuid?: string;
	message: string;
}

export interface ChatSendResponse {
	success: boolean;
	error?: string;
}
