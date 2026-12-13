export function VegBadge({ veg }) {
  return (
    <span
      title={veg ? 'Vegetarian' : 'Non-Vegetarian'}
      className={`inline-flex h-4 w-4 items-center justify-center rounded-[4px] border ${
        veg ? 'border-emerald-600' : 'border-red-600'
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${veg ? 'bg-emerald-600' : 'bg-red-600'}`}
      />
    </span>
  );
}
