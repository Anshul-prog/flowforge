import { useAuthStore } from '../stores/authStore';
import { Placeholder } from '../components/Placeholder';

export function SettingsPage() {
  const user = useAuthStore((s) => s.user);
  const org = useAuthStore((s) => s.org);
  const logout = useAuthStore((s) => s.logout);
  return (
    <Placeholder title="Settings">
      <p>
        User: {user?.name} ({user?.email})
      </p>
      <p>
        Organization: {org?.name} — role {org?.role}
      </p>
      <button onClick={() => void logout()}>Log out</button>
    </Placeholder>
  );
}
