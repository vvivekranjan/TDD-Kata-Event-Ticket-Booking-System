import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ApiError } from '../api/client';
import { EventSearchFilters } from '../api/events.api';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Spinner } from '../components/ui/Spinner';
import { BookEventModal } from '../features/bookings/BookEventModal';
import { EventCard } from '../features/events/EventCard';
import { EventFiltersBar, FilterFormValues } from '../features/events/EventFiltersBar';
import { useEventsQuery } from '../features/events/useEvents';
import { EVENT_CATEGORIES, EventCategory } from '../lib/constants';
import { useDebouncedValue } from '../lib/useDebouncedValue';
import { EventDto } from '../types/api';

function parseCategoryParam(raw: string | null): EventCategory | '' {
  if (raw && (EVENT_CATEGORIES as readonly string[]).includes(raw)) {
    return raw as EventCategory;
  }
  return '';
}

function readFiltersFromParams(params: URLSearchParams): FilterFormValues {
  return {
    name: params.get('name') ?? '',
    venue: params.get('venue') ?? '',
    category: parseCategoryParam(params.get('category')),
    from: params.get('from') ?? '',
    to: params.get('to') ?? '',
    minPrice: params.get('minPrice') ?? '',
    maxPrice: params.get('maxPrice') ?? '',
  };
}

function rupeesToCents(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const num = Number(trimmed);
  if (Number.isNaN(num) || num < 0) return undefined;
  return Math.round(num * 100);
}

export function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [formValues, setFormValues] = useState<FilterFormValues>(() =>
    readFiltersFromParams(searchParams),
  );
  const [selectedEvent, setSelectedEvent] = useState<EventDto | null>(null);

  const debouncedName = useDebouncedValue(formValues.name, 300);
  const debouncedVenue = useDebouncedValue(formValues.venue, 300);
  const debouncedMinPrice = useDebouncedValue(formValues.minPrice, 300);
  const debouncedMaxPrice = useDebouncedValue(formValues.maxPrice, 300);

  // Sync debounced/immediate filters back to URL query params
  useEffect(() => {
    const next = new URLSearchParams();
    if (debouncedName.trim()) next.set('name', debouncedName.trim());
    if (debouncedVenue.trim()) next.set('venue', debouncedVenue.trim());
    if (formValues.category) next.set('category', formValues.category);
    if (formValues.from) next.set('from', formValues.from);
    if (formValues.to) next.set('to', formValues.to);
    if (debouncedMinPrice.trim()) next.set('minPrice', debouncedMinPrice.trim());
    if (debouncedMaxPrice.trim()) next.set('maxPrice', debouncedMaxPrice.trim());

    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true });
    }
  }, [
    debouncedName,
    debouncedVenue,
    formValues.category,
    formValues.from,
    formValues.to,
    debouncedMinPrice,
    debouncedMaxPrice,
    searchParams,
    setSearchParams,
  ]);

  const minPriceCents = rupeesToCents(debouncedMinPrice);
  const maxPriceCents = rupeesToCents(debouncedMaxPrice);

  const rangeError = useMemo(() => {
    if (formValues.from && formValues.to && formValues.from > formValues.to) {
      return 'From date must not be after To date.';
    }
    if (
      minPriceCents !== undefined &&
      maxPriceCents !== undefined &&
      minPriceCents > maxPriceCents
    ) {
      return 'Min price must not exceed Max price.';
    }
    return null;
  }, [formValues.from, formValues.to, minPriceCents, maxPriceCents]);

  const apiFilters: EventSearchFilters = useMemo(
    () => ({
      name: debouncedName.trim() || undefined,
      venue: debouncedVenue.trim() || undefined,
      category: formValues.category || undefined,
      from: formValues.from || undefined,
      to: formValues.to || undefined,
      minPriceCents,
      maxPriceCents,
    }),
    [
      debouncedName,
      debouncedVenue,
      formValues.category,
      formValues.from,
      formValues.to,
      minPriceCents,
      maxPriceCents,
    ],
  );

  const {
    data: events,
    isLoading,
    isError,
    error,
    refetch,
  } = useEventsQuery(apiFilters, !rangeError);

  const handleFilterChange = (partial: Partial<FilterFormValues>) => {
    setFormValues((prev) => ({ ...prev, ...partial }));
  };

  const handleClearFilters = () => {
    const cleared: FilterFormValues = {
      name: '',
      venue: '',
      category: '',
      from: '',
      to: '',
      minPrice: '',
      maxPrice: '',
    };
    setFormValues(cleared);
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const hasActiveFilters = Object.values(formValues).some((v) => v !== '');

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Upcoming Events</h1>
        <p className="mt-1 text-sm text-slate-600">
          Discover concerts, conferences, sports, and theatre near you.
        </p>
      </div>

      <EventFiltersBar
        values={formValues}
        rangeError={rangeError}
        onChange={handleFilterChange}
        onClear={handleClearFilters}
      />

      {isLoading && <Spinner label="Loading upcoming events..." />}

      {isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <span>{error instanceof ApiError ? error.message : 'Failed to load events.'}</span>
          <Button variant="secondary" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}

      {!isLoading && !isError && events && events.length === 0 && (
        <EmptyState
          title="No upcoming events found"
          description={
            hasActiveFilters
              ? 'Try adjusting or clearing your search filters.'
              : 'Check back soon for newly announced events.'
          }
          action={
            hasActiveFilters ? (
              <Button variant="secondary" onClick={handleClearFilters}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      )}

      {!isLoading && !isError && events && events.length > 0 && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBook={setSelectedEvent} />
          ))}
        </div>
      )}

      <BookEventModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />
    </section>
  );
}
