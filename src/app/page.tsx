import { getCurrentUser } from "@/lib/auth";
import Messenger from "@/components/Messenger";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();
  const me = user
    ? { id: user.id, username: user.username, name: user.name, bio: user.bio }
    : null;
  return <Messenger initialMe={me} />;
}
