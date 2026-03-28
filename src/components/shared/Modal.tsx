import React from 'react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, size = 'md' }) => {
  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-2xl',
    lg: 'max-w-4xl',
    xl: 'max-w-6xl'
  };

  return (
    <div className="fixed inset-0 backdrop-blur-sm bg-black/20 flex items-center justify-center z-50 p-3 sm:p-4">
      <div className={`bg-white rounded-xl sm:rounded-2xl w-full ${sizeClasses[size]} max-h-[95vh] sm:max-h-[90vh] overflow-y-auto shadow-2xl`}>
        <div className="sticky top-0 bg-white border-b border-gray-200 px-4 sm:px-6 lg:px-8 py-4 sm:py-6 rounded-t-xl sm:rounded-t-2xl">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800 pr-4">{title}</h2>
            <button 
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 text-2xl min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors flex-shrink-0"
            >
              ×
            </button>
          </div>
        </div>
        <div className="p-4 sm:p-6 lg:p-8">
          {children}
        </div>
      </div>
    </div>
  );
};

type ConfirmVariant = 'danger' | 'warning' | 'success' | 'default';

const variantConfig: Record<ConfirmVariant, { btn: string; iconBg: string; iconColor: string }> = {
  danger:  { btn: 'bg-red-600 hover:bg-red-700',       iconBg: 'bg-red-100',    iconColor: 'text-red-600' },
  warning: { btn: 'bg-orange-600 hover:bg-orange-700', iconBg: 'bg-orange-100', iconColor: 'text-orange-600' },
  success: { btn: 'bg-green-600 hover:bg-green-700',   iconBg: 'bg-green-100',  iconColor: 'text-green-600' },
  default: { btn: 'bg-blue-600 hover:bg-blue-700',     iconBg: 'bg-blue-100',   iconColor: 'text-blue-600' },
};

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: ConfirmVariant;
  icon?: React.ReactNode;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen, onClose, onConfirm, title, message,
  confirmText = 'Konfirmasi', cancelText = 'Batal',
  variant = 'default', icon,
}) => {
  if (!isOpen) return null;
  const { btn, iconBg, iconColor } = variantConfig[variant];

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl p-6 max-w-sm w-full mx-4" onClick={(e) => e.stopPropagation()}>
        {icon && (
          <div className={`w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${iconBg}`}>
            <span className={iconColor}>{icon}</span>
          </div>
        )}
        <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2 text-center">{title}</h3>
        <p className="text-sm sm:text-base text-gray-600 mb-6 text-center">{message}</p>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 bg-gray-200 text-gray-800 py-2.5 px-4 rounded-lg font-medium hover:bg-gray-300 transition-colors min-h-[44px] text-sm sm:text-base">
            {cancelText}
          </button>
          <button onClick={() => { onConfirm(); onClose(); }} className={`flex-1 text-white py-2.5 px-4 rounded-lg font-medium transition-colors min-h-[44px] text-sm sm:text-base ${btn}`}>
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};
