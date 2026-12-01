import { Bell, MapPin } from "lucide-react";

type NativePageHeaderProps = {
  title: string;
  city?: string;
  userInitial?: string;
  onProfile: () => void;
  actions?: React.ReactNode;
};

export default function NativePageHeader({ title, city, userInitial, onProfile, actions }: NativePageHeaderProps) {
  return (
    <div className="native-page-header">
      <div className="native-brand-mark" aria-hidden="true">h</div>
      <div className="native-header-copy">
        <span className="native-header-title">{title}</span>
        <span className="native-header-location"><MapPin size={12}/>{city || "Pakistan"}, Pakistan</span>
      </div>
      <div className="native-header-actions">
        {actions}
        <button className="native-profile-button" aria-label="Open profile" onClick={onProfile}>{userInitial || "S"}</button>
      </div>
    </div>
  );
}
