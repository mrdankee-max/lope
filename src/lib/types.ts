export type UserLite = {
  id: number;
  username: string;
  name: string;
  bio: string;
  isBot: boolean;
  online: boolean;
  lastSeen: string;
  avatarUrl?: string | null;
};

export type Msg = {
  id: number;
  chatId: number;
  senderId: number;
  text: string;
  replyToId: number | null;
  createdAt: string;
  editedAt: string | null;
  readAt: string | null;
};

export type ChatItem = {
  id: number;
  saved: boolean;
  peer: UserLite;
  last: Msg | null;
  unread: number;
};

export type Me = {
  id: number;
  username: string;
  name: string;
  bio: string;
  birthday?: string | null;
  avatarUrl?: string | null;
};
