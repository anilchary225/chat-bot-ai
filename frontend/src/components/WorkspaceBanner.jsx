import { BookOpen, Bot, Briefcase, KeyRound, LifeBuoy, MessageCircle, Newspaper, Settings, ShieldCheck, User } from "lucide-react";
import Orb from "./Orb";

const icons = {
  docs: BookOpen, agents: Bot, jobs: Briefcase, chat: MessageCircle, settings: Settings,
  api: KeyRound, support: LifeBuoy, updates: Newspaper, admin: ShieldCheck, profile: User,
};

export default function WorkspaceBanner({ kind, title, description, children }) {
  const Icon = icons[kind];
  return (
    <div className="workspace-banner">
      <header className="workspace-intro">
        <div>
          <h1>{title}</h1>
          <p>{description}</p>
          {children && <div className="workspace-start">{children}</div>}
        </div>
        <div className="workspace-art" aria-hidden="true">
          <div className="workspace-sheet">
            {Icon ? <Icon size={54} strokeWidth={1.6} /> : <><b /><i /><i /></>}
            <b /><i /><i /><i /><b /><i /><i />
          </div>
          <Orb size={88} still />
        </div>
      </header>
    </div>
  );
}
