import type { ReelComment } from '@/features/reels/domain/commentTypes';
import { AvatarImages } from '@/shared/data/images';

const users = {
  natalie: {
    name: 'Natalie Reynolds',
    handle: 'natalie.reynolds',
    avatar: AvatarImages.natalie,
    verified: true,
    isCreator: true,
  },
  frank: {
    name: 'frank',
    handle: 'frankdegods',
    avatar: AvatarImages.frank,
    verified: true,
  },
  andy: {
    name: 'andy',
    handle: 'andy',
    avatar: AvatarImages.andy,
    verified: true,
  },
  empt: {
    name: 'everythingempty',
    handle: 'everythingempt0',
    avatar: AvatarImages.empt,
    verified: true,
  },
  cipher: {
    name: 'cipher',
    handle: 'ciphervoyager',
    avatar: AvatarImages.cipher,
    verified: true,
  },
  jg: {
    name: 'jg',
    handle: 'jotagezin',
    avatar: AvatarImages.jg,
  },
  tasha: {
    name: 'tasha',
    handle: 'tashafxs',
    avatar: AvatarImages.smb,
  },
};

export const COMMENT_THREADS: Record<string, ReelComment[]> = {
  'reel-sable': [
    {
      id: 'sable-c1',
      user: users.andy,
      text: 'The patience part is the whole edge. Copying this sizing.',
      time: '2m',
      likes: 42,
      creatorLiked: true,
      replies: [
        {
          id: 'sable-r1',
          user: users.natalie,
          text: 'Exactly. Let the setup come to you.',
          time: '1m',
          likes: 12,
        },
      ],
    },
    {
      id: 'sable-c2',
      user: users.jg,
      text: 'That entry was clean. Are you still holding at 71?',
      time: '18m',
      likes: 18,
    },
    {
      id: 'sable-c3',
      user: users.cipher,
      text: 'This is the energy. Less noise, better fills.',
      time: '1h',
      likes: 31,
    },
    {
      id: 'sable-c4',
      user: users.frank,
      text: 'Copying. One screen, one bias.',
      time: '2h',
      likes: 64,
      replies: [
        {
          id: 'sable-r2',
          user: users.andy,
          text: 'The frank seal of approval. We are so back.',
          time: '1h',
          likes: 9,
        },
        {
          id: 'sable-r3',
          user: users.natalie,
          text: 'Copy desk is open.',
          time: '52m',
          likes: 5,
        },
      ],
    },
  ],
  'reel-frank': [
    {
      id: 'frank-c1',
      user: users.empt,
      text: 'The trade is the boring part. The consistency is the product.',
      time: '4m',
      likes: 88,
      pinned: true,
    },
    {
      id: 'frank-c2',
      user: users.natalie,
      text: 'I need this on a billboard.',
      time: '12m',
      likes: 27,
      replies: [
        {
          id: 'frank-r1',
          user: users.frank,
          text: 'Put it on your fridge. Reminders work better there.',
          time: '8m',
          likes: 19,
        },
      ],
    },
    {
      id: 'frank-c3',
      user: users.cipher,
      text: 'Every fill posted. That is the transparency I want from a copy desk.',
      time: '32m',
      likes: 56,
      creatorLiked: true,
    },
    {
      id: 'frank-c4',
      user: users.tasha,
      text: 'Following for the risk management, staying for the charts.',
      time: '1h',
      likes: 14,
    },
  ],
  'reel-cipher': [
    {
      id: 'cipher-c1',
      user: users.frank,
      text: 'Doing less is underrated. Position sizing is the whole game.',
      time: '6m',
      likes: 39,
    },
    {
      id: 'cipher-c2',
      user: users.andy,
      text: 'NYC tape hits different at midnight.',
      time: '22m',
      likes: 21,
    },
    {
      id: 'cipher-c3',
      user: users.natalie,
      text: 'The discipline is the edge. Stealing this reminder.',
      time: '1h',
      likes: 12,
    },
  ],
  'reel-andy': [
    {
      id: 'andy-c1',
      user: users.jg,
      text: '3am and still checking the tape. This is a support group.',
      time: '3m',
      likes: 18,
    },
    {
      id: 'andy-c2',
      user: users.empt,
      text: 'Only fade if the crowd is crowded. That ETH position looks lonely though.',
      time: '45m',
      likes: 33,
    },
    {
      id: 'andy-c3',
      user: users.tasha,
      text: 'Seoul > every other trading floor.',
      time: '2h',
      likes: 41,
    },
  ],
  'reel-natalie': [
    {
      id: 'natalie-c1',
      user: users.empt,
      text: 'Closing the app was the best trade I made all week.',
      time: '1m',
      likes: 120,
      pinned: true,
      replies: [
        {
          id: 'natalie-r1',
          user: users.frank,
          text: 'Touching grass is a legitimate risk strategy.',
          time: '42s',
          likes: 47,
        },
      ],
    },
    {
      id: 'natalie-c2',
      user: users.andy,
      text: 'Taking the win and logging off is elite behavior.',
      time: '8m',
      likes: 38,
    },
    {
      id: 'natalie-c3',
      user: users.cipher,
      text: 'The market will still be here tomorrow.',
      time: '44m',
      likes: 26,
    },
  ],
};

export function getCommentThreads(reelId: string) {
  return (COMMENT_THREADS[reelId] ?? COMMENT_THREADS['reel-frank']).map((comment) => ({
    ...comment,
    replies: comment.replies?.map((reply) => ({ ...reply })),
  }));
}
