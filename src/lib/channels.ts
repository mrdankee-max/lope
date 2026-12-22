export type LocalChannel = {
  id: string;
  name: string;
  about: string;
  createdAt: number;
  posts: { id: string; text: string; at: number }[];
};

const KEY = "lope-channels";

export function loadChannels(): LocalChannel[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as LocalChannel[];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveChannels(list: LocalChannel[]) {
  localStorage.setItem(KEY, JSON.stringify(list));
}

export function createChannel(name: string, about = ""): LocalChannel {
  const ch: LocalChannel = {
    id: `ch_${Date.now()}`,
    name: name.trim(),
    about: about.trim(),
    createdAt: Date.now(),
    posts: [],
  };
  const list = loadChannels();
  list.unshift(ch);
  saveChannels(list);
  return ch;
}

export function addPost(channelId: string, text: string) {
  const list = loadChannels();
  const ch = list.find((c) => c.id === channelId);
  if (!ch) return null;
  ch.posts.unshift({ id: `p_${Date.now()}`, text: text.trim(), at: Date.now() });
  saveChannels(list);
  return ch;
}
