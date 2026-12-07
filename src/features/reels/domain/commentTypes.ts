import type { ImageSource } from 'expo-image';

export type CommentUser = {
  name: string;
  handle: string;
  avatar: ImageSource;
  verified?: boolean;
  isCreator?: boolean;
};

export type CommentReply = {
  id: string;
  user: CommentUser;
  text: string;
  time: string;
  likes: number;
  liked?: boolean;
};

export type ReelComment = {
  id: string;
  user: CommentUser;
  text: string;
  time: string;
  likes: number;
  liked?: boolean;
  pinned?: boolean;
  creatorLiked?: boolean;
  replies?: CommentReply[];
};
