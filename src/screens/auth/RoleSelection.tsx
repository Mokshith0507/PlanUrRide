import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Car, User, ArrowRight, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { UserRole } from '@/types';

export function RoleSelection() {
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);

  const handleContinue = () => {
    if (!selectedRole) return;

    sessionStorage.setItem('selectedRole', selectedRole);
    navigate('/login');
  };

  const roles: {
    id: UserRole;
    label: string;
    description: string;
    icon: typeof Car;
    iconColor: string;
    iconBg: string;
    selectedBg: string;
    selectedBorder: string;
  }[] = [
    {
      id: 'driver',
      label: 'Driver',
      description: 'Share city corridor lifts or post outstation trips',
      icon: Car,
      iconColor: 'text-blue-600',
      iconBg: 'bg-blue-50',
      selectedBg: 'bg-blue-50/70',
      selectedBorder: 'border-blue-500',
    },
    {
      id: 'passenger',
      label: 'Passenger',
      description: 'Book verified city lifts or reserve outstation seats',
      icon: User,
      iconColor: 'text-emerald-600',
      iconBg: 'bg-emerald-50',
      selectedBg: 'bg-emerald-50/70',
      selectedBorder: 'border-emerald-500',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-slate-900 text-white rounded-2xl mb-3 shadow-md">
            <Car className="w-7 h-7" />
          </div>

          <h1 className="text-2xl font-bold text-slate-900">PlanUrRide</h1>

          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Verified City Lifts &amp; Advance Outstation Seat Sharing
          </p>
        </div>

        {/* Role Cards */}
        <div className="space-y-4">
          {roles.map((role) => {
            const Icon = role.icon;
            const isSelected = selectedRole === role.id;

            return (
              <button
                key={role.id}
                type="button"
                onClick={() => setSelectedRole(role.id)}
                className={`w-full flex items-center gap-4 p-5 rounded-2xl border-2 transition-all duration-200 text-left ${
                  isSelected
                    ? `${role.selectedBg} ${role.selectedBorder} shadow-md`
                    : 'bg-white border-slate-200 hover:border-slate-400 hover:shadow-sm'
                }`}
              >
                {/* Icon */}
                <div
                  className={`flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center ${role.iconBg}`}
                >
                  <Icon size={24} className={role.iconColor} />
                </div>

                {/* Text */}
                <div className="flex-1">
                  <p className="font-bold text-slate-900">{role.label}</p>

                  <p className="text-sm text-slate-500 mt-0.5">
                    {role.description}
                  </p>
                </div>

                {/* Selection indicator */}
                {isSelected && (
                  <div
                    className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center ${
                      role.id === 'driver' ? 'bg-blue-600' : 'bg-emerald-600'
                    }`}
                  >
                    <svg
                      className="w-4 h-4 text-white"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Buttons */}
        <div className="flex gap-3 mt-6">
          <Button
            variant="secondary"
            size="lg"
            onClick={() => navigate('/')}
            className="flex-1 bg-white text-slate-900 border border-slate-200 hover:bg-slate-100"
          >
            <ArrowLeft className="mr-1.5" size={18} />
            Back
          </Button>

          <Button
            size="lg"
            disabled={!selectedRole}
            onClick={handleContinue}
            className="flex-1 bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 border-0"
          >
            Continue
            <ArrowRight className="ml-2" size={18} />
          </Button>
        </div>
      </div>
    </div>
  );
}
