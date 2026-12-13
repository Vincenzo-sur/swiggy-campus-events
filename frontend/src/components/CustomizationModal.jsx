import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, X } from 'lucide-react';
import { formatCurrency } from '../utils/format';
import { SPRING_SNAPPY } from '../utils/motion';
import { VegBadge } from './VegBadge';

export function CustomizationModal({ item, onClose, onConfirm }) {
  const [selected, setSelected] = useState({});
  const [quantity, setQuantity] = useState(1);
  const [dietaryNotes, setDietaryNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!item) return;
    const defaults = {};
    for (const group of item.customizationGroups || []) {
      if (group.required && group.options?.length > 0) {
        defaults[group.name] = [group.options[0].label];
      } else {
        defaults[group.name] = [];
      }
    }
    setSelected(defaults);
    setQuantity(1);
    setDietaryNotes('');
    setError('');
  }, [item]);

  const toggleOption = (group, optionLabel) => {
    setError('');
    setSelected((prev) => {
      const current = prev[group.name] || [];
      if (group.multiSelect) {
        const exists = current.includes(optionLabel);
        return {
          ...prev,
          [group.name]: exists
            ? current.filter((l) => l !== optionLabel)
            : [...current, optionLabel],
        };
      }
      return {
        ...prev,
        [group.name]: [optionLabel],
      };
    });
  };

  let extraUnitPrice = 0;
  for (const group of item?.customizationGroups || []) {
    const chosen = selected[group.name] || [];
    for (const opt of group.options || []) {
      if (chosen.includes(opt.label)) {
        extraUnitPrice += Number(opt.priceDelta || 0);
      }
    }
  }

  const unitPrice = (item ? Number(item.price) : 0) + extraUnitPrice;
  const totalPrice = unitPrice * quantity;

  const handleConfirm = () => {
    for (const group of item?.customizationGroups || []) {
      if (group.required && (!selected[group.name] || selected[group.name].length === 0)) {
        setError(`Please select an option for ${group.name}`);
        return;
      }
    }
    onConfirm({ quantity, customizations: selected, dietaryNotes, unitPrice });
  };

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 32, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={SPRING_SNAPPY}
            className="max-h-[90vh] w-full max-w-lg overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
          >
        <div className="flex items-start justify-between border-b border-zinc-100 px-6 py-5">
          <div className="pr-4">
            <div className="flex items-center gap-2">
              <VegBadge veg={item.veg} />
              <span className="text-xs font-medium text-zinc-500">{item.category}</span>
            </div>
            <h3 className="mt-1 text-lg font-bold text-zinc-900">{item.name}</h3>
            <p className="mt-0.5 text-sm text-zinc-500">{item.description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[55vh] space-y-5 overflow-y-auto px-6 py-5">
          {(item.customizationGroups || []).map((group) => {
            const chosen = selected[group.name] || [];
            return (
              <div key={group.name} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-zinc-900">{group.name}</span>
                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                    {group.required ? 'Required' : 'Optional'}
                    {group.multiSelect ? ' • Multi-select' : ''}
                  </span>
                </div>

                <div className="space-y-2">
                  {(group.options || []).map((opt) => {
                    const isChecked = chosen.includes(opt.label);
                    const delta = Number(opt.priceDelta || 0);
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => toggleOption(group, opt.label)}
                        className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition ${
                          isChecked
                            ? 'border-orange-500 bg-orange-50/70 text-zinc-900'
                            : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-4 w-4 items-center justify-center border ${
                              group.multiSelect ? 'rounded-[4px]' : 'rounded-full'
                            } ${
                              isChecked
                                ? 'border-orange-500 bg-orange-500'
                                : 'border-zinc-300 bg-white'
                            }`}
                          >
                            {isChecked && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                          </span>
                          <span className="font-medium">{opt.label}</span>
                        </div>
                        <span className="text-xs font-semibold text-zinc-500">
                          {delta > 0 ? `+${formatCurrency(delta)}` : 'Included'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div>
            <label className="block text-sm font-bold text-zinc-900">
              Allergy / Dietary Note <span className="font-normal text-zinc-400">(optional)</span>
            </label>
            <input
              type="text"
              value={dietaryNotes}
              onChange={(e) => setDietaryNotes(e.target.value)}
              placeholder="e.g., No peanuts, no onion"
              maxLength={200}
              className="mt-2 w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-zinc-100 bg-zinc-50/70 px-6 py-4">
          <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-2 py-1.5">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="rounded-lg p-1 text-zinc-600 hover:bg-zinc-100"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-6 text-center text-sm font-bold">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(10, q + 1))}
              className="rounded-lg p-1 text-zinc-600 hover:bg-zinc-100"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={handleConfirm}
            className="flex-1 rounded-xl bg-[#FC8019] px-5 py-3 text-sm font-bold text-white shadow-sm shadow-orange-200 transition hover:bg-orange-600"
          >
            Add to Cart • {formatCurrency(totalPrice)}
          </motion.button>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
