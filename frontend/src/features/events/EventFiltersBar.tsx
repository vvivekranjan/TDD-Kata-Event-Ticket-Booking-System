import { Button } from '../../components/ui/Button';
import { CATEGORY_LABELS, EVENT_CATEGORIES, EventCategory } from '../../lib/constants';

export interface FilterFormValues {
  name: string;
  venue: string;
  category: EventCategory | '';
  from: string;
  to: string;
  minPrice: string;
  maxPrice: string;
}

interface EventFiltersBarProps {
  values: FilterFormValues;
  rangeError: string | null;
  onChange: (next: Partial<FilterFormValues>) => void;
  onClear: () => void;
}

export function EventFiltersBar({ values, rangeError, onChange, onClear }: EventFiltersBarProps) {
  const hasFilters = Object.values(values).some((val) => val !== '');

  return (
    <section
      aria-label="Event filters"
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1">
          <label htmlFor="filter-name" className="block text-xs font-medium text-slate-600">
            Event name
          </label>
          <input
            id="filter-name"
            type="text"
            placeholder="Search by name..."
            value={values.name}
            onChange={(e) => onChange({ name: e.target.value })}
            className="block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="filter-venue" className="block text-xs font-medium text-slate-600">
            Venue
          </label>
          <input
            id="filter-venue"
            type="text"
            placeholder="Search by venue..."
            value={values.venue}
            onChange={(e) => onChange({ venue: e.target.value })}
            className="block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="filter-category" className="block text-xs font-medium text-slate-600">
            Category
          </label>
          <select
            id="filter-category"
            value={values.category}
            onChange={(e) => onChange({ category: e.target.value as EventCategory | '' })}
            className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
          >
            <option value="">All categories</option>
            {EVENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end">
          <Button
            variant="secondary"
            size="md"
            disabled={!hasFilters}
            onClick={onClear}
            className="w-full"
          >
            Clear
          </Button>
        </div>

        <div className="space-y-1">
          <label htmlFor="filter-from" className="block text-xs font-medium text-slate-600">
            From date
          </label>
          <input
            id="filter-from"
            type="date"
            value={values.from}
            onChange={(e) => onChange({ from: e.target.value })}
            className="block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="filter-to" className="block text-xs font-medium text-slate-600">
            To date
          </label>
          <input
            id="filter-to"
            type="date"
            value={values.to}
            onChange={(e) => onChange({ to: e.target.value })}
            className="block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="filter-min-price" className="block text-xs font-medium text-slate-600">
            Min price (₹)
          </label>
          <input
            id="filter-min-price"
            type="number"
            min="0"
            step="1"
            placeholder="0"
            value={values.minPrice}
            onChange={(e) => onChange({ minPrice: e.target.value })}
            className="block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="filter-max-price" className="block text-xs font-medium text-slate-600">
            Max price (₹)
          </label>
          <input
            id="filter-max-price"
            type="number"
            min="0"
            step="1"
            placeholder="Any"
            value={values.maxPrice}
            onChange={(e) => onChange({ maxPrice: e.target.value })}
            className="block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
          />
        </div>
      </div>

      {rangeError && (
        <p role="alert" className="mt-3 text-xs font-medium text-red-600">
          {rangeError}
        </p>
      )}
    </section>
  );
}
