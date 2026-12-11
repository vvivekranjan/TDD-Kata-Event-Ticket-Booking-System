import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { CATEGORY_LABELS } from '../../lib/constants';
import { formatCurrencyFromCents, formatDateTime } from '../../lib/formatters';
import { EventDto } from '../../types/api';

interface EventCardProps {
  event: EventDto;
  onBook: (event: EventDto) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const hasStarted = new Date(event.startsAt).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable === 0;
  const isDisabled = hasStarted || isSoldOut;

  let buttonLabel = 'Book tickets';
  if (hasStarted) {
    buttonLabel = 'Event started';
  } else if (isSoldOut) {
    buttonLabel = 'Sold out';
  }

  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-2">
          <Badge variant="indigo">{CATEGORY_LABELS[event.category]}</Badge>
          <span className="font-mono text-xs font-medium text-slate-500">{event.code}</span>
        </div>

        <h2 className="mt-3 text-lg font-semibold text-slate-900">{event.name}</h2>

        <dl className="mt-3 space-y-1.5 text-sm text-slate-600">
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500">Venue</dt>
            <dd className="text-right font-medium text-slate-800">{event.venue}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500">Starts</dt>
            <dd className="text-right text-slate-800">{formatDateTime(event.startsAt)}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500">Price</dt>
            <dd className="text-right font-semibold text-slate-900">
              {formatCurrencyFromCents(event.ticketPriceCents)}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500">Availability</dt>
            <dd className="text-right">
              <Badge variant={isSoldOut ? 'red' : 'green'}>
                {event.seatsAvailable} {event.seatsAvailable === 1 ? 'seat' : 'seats'} left
              </Badge>
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 pt-3 border-t border-slate-100">
        <Button
          variant="primary"
          className="w-full"
          disabled={isDisabled}
          onClick={() => onBook(event)}
        >
          {buttonLabel}
        </Button>
      </div>
    </article>
  );
}
