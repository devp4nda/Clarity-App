import React from 'react';
import {
  ShoppingBag,
  Utensils,
  Bus,
  Shirt,
  Home,
  ReceiptText,
  Undo2,
  Wallet,
  Layers,
} from 'lucide-react';

interface CategoryIconProps {
  category: string;
  entryType?: 'expense' | 'shared' | 'refund' | 'bill_payment';
  size?: 'xs' | 'sm' | 'md';
  withBadge?: boolean;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  category,
  entryType,
  size = 'sm',
  withBadge = true,
}) => {
  const iconSizeClass =
    size === 'xs'
      ? 'w-3.5 h-3.5'
      : size === 'sm'
      ? 'w-4 h-4'
      : 'w-4.5 h-4.5';

  const badgeSizeClass =
    size === 'xs'
      ? 'w-6 h-6 rounded-lg'
      : size === 'sm'
      ? 'w-8 h-8 rounded-xl'
      : 'w-9 h-9 rounded-xl';

  const renderGlyph = () => {
    if (entryType === 'refund') {
      return <Undo2 className={`${iconSizeClass} text-[#0284C7] shrink-0`} />;
    }
    if (entryType === 'bill_payment') {
      return <ReceiptText className={`${iconSizeClass} text-[#0369A1] shrink-0`} />;
    }

    const normalized = category.toLowerCase();
    if (normalized.includes('food') || normalized.includes('dining')) {
      return <Utensils className={`${iconSizeClass} text-[#0369A1] shrink-0`} />;
    }
    if (normalized.includes('transit') || normalized.includes('transport')) {
      return <Bus className={`${iconSizeClass} text-[#0369A1] shrink-0`} />;
    }
    if (normalized.includes('cloth') || normalized.includes('apparel')) {
      return <Shirt className={`${iconSizeClass} text-[#0369A1] shrink-0`} />;
    }
    if (normalized.includes('house') || normalized.includes('home')) {
      return <Home className={`${iconSizeClass} text-[#0369A1] shrink-0`} />;
    }
    if (normalized.includes('flexible')) {
      return <Wallet className={`${iconSizeClass} text-[#0369A1] shrink-0`} />;
    }
    if (normalized.includes('all')) {
      return <Layers className={`${iconSizeClass} text-[#0369A1] shrink-0`} />;
    }
    // Default: Essentials / groceries / general
    return <ShoppingBag className={`${iconSizeClass} text-[#0369A1] shrink-0`} />;
  };

  if (!withBadge) {
    return renderGlyph();
  }

  return (
    <span
      className={`${badgeSizeClass} bg-[#E0F2FE] border border-[#BAE6FD] flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      {renderGlyph()}
    </span>
  );
};
