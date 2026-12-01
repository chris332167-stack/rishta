import { Compass, Heart, MessageCircle, UserRound } from "lucide-react";

const tabs = [
  { section: "Discover", label: "Discover", icon: Compass },
  { section: "Likes & matches", label: "Likes / Requests", icon: Heart },
  { section: "Messages", label: "Matches & Chat", icon: MessageCircle },
  { section: "My profile", label: "Profile", icon: UserRound },
];

type MobileBottomTabsProps = {
  section: string;
  onSectionChange: (section: string) => void;
  onUnauthenticatedProfile: () => void;
};

export default function MobileBottomTabs({ section, onSectionChange, onUnauthenticatedProfile }: MobileBottomTabsProps) {
  return (
    <nav className="mobile-nav mobile-bottom-tabs" aria-label="Main navigation">
      {tabs.map(({ section: target, label, icon: Icon }) => (
        <button key={target} type="button" className={section === target ? "active" : ""} aria-current={section === target ? "page" : undefined}
          onClick={() => target === "My profile" ? onUnauthenticatedProfile() : onSectionChange(target)}>
          <Icon size={20}/><span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
