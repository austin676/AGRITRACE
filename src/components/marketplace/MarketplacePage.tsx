
import { useI18n } from '../../i18n';
import Marketplace from './Marketplace';

interface MarketplacePageProps {
  onBack: () => void;
}

export function MarketplacePage({ onBack }: MarketplacePageProps) {
  const { t } = useI18n();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold text-gray-900">
                {t('SABZI MANDI')}
              </h1>
            </div>
            <button
              onClick={onBack}
              className="text-gray-500 hover:text-gray-700 font-medium"
            >
              {t('common.changeRole')}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Marketplace />
      </div>
    </div>
  );
}