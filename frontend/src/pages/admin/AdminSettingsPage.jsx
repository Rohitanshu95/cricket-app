import { Link } from 'react-router-dom';
import { Megaphone, Radio, ShieldCheck, ShieldAlert, Trophy, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { MobilePage, StaggerItem, StaggerList } from '../../components/common/MotionPrimitives';

export default function AdminSettingsPage() {
  const { user } = useAuth();
  const { connected } = useSocket();

  const shortcuts = [
    { to: '/players', label: 'Manage Players', desc: 'Register, edit, upload Cloudinary photos', icon: Users },
    { to: '/series', label: 'Manage Series & Teams', desc: 'Create series, divide & lock Team A/B', icon: Trophy },
    { to: '/matches', label: 'Match Centre', desc: 'Schedule Internal, Inbound & Outbound', icon: Radio },
    { to: '/opponents', label: 'External Opponents', desc: 'Manage visiting & host opponent teams', icon: ShieldAlert },
    { to: '/announcements', label: 'Announcements', desc: 'Publish & pin club notices', icon: Megaphone },
  ];

  return (
    <MobilePage className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-slate-900">Admin Console</h2>
        <p className="text-xs text-slate-500">KSC operations &amp; system status</p>
      </div>

      <section className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2 text-xs shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-slate-500 flex items-center gap-1.5 font-medium">
            <ShieldCheck className="h-4 w-4 text-emerald-700" /> Signed In As
          </span>
          <span className="font-bold text-slate-900">
            {user?.displayName} ({user?.role})
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-500 font-medium">Real-Time Socket.IO</span>
          <span className={connected ? 'text-emerald-700 font-bold' : 'text-amber-600 font-bold'}>
            {connected ? 'Connected' : 'Reconnecting...'}
          </span>
        </div>
      </section>

      <StaggerList className="space-y-2.5">
        {shortcuts.map(({ to, label, desc, icon: Icon }) => (
          <StaggerItem key={to}>
            <Link
              to={to}
              className="flex items-center gap-3 rounded-2xl bg-white border border-slate-200 p-3.5 shadow-sm active:bg-slate-50"
            >
              <div className="h-10 w-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-800">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">{label}</p>
                <p className="text-[11px] text-slate-500">{desc}</p>
              </div>
            </Link>
          </StaggerItem>
        ))}
      </StaggerList>
    </MobilePage>
  );
}
