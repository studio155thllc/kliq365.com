import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CalendarDays, MapPin, Ticket, Users, Wifi } from "lucide-react";
import { toast } from "sonner";
import type { KliqEvent } from "../types";
import { kliqApi } from "../api";
import { Avatar } from "./Avatar";

const CATEGORIES = ["All", "Creators", "Photo", "Community", "Music"];

const money = (cents: number, currency: string) =>
  cents === 0
    ? "Free"
    : new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);

const when = (value: string) =>
  new Date(value).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

export function Events() {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState("All");
  const [open, setOpen] = useState<KliqEvent | null>(null);

  const listKey = ["kliq365", "events", category];
  const { data: events, isPending } = useQuery({
    queryKey: listKey,
    queryFn: () => kliqApi.getEvents(category),
  });
  const { data: tickets } = useQuery({
    queryKey: ["kliq365", "tickets"],
    queryFn: () => kliqApi.getMyTickets(),
  });

  const rsvp = async (event: KliqEvent) => {
    try {
      const updated = await kliqApi.toggleRsvp(event.slug);
      queryClient.setQueryData<KliqEvent[]>(listKey, (prev) =>
        (prev ?? []).map((e) => (e.id === updated.id ? updated : e)),
      );
      if (open?.id === updated.id) setOpen(updated);
      toast.success(updated.rsvped ? "You're going" : "RSVP removed");
    } catch {
      toast.error("Couldn't update your RSVP.");
    }
  };

  const buy = async (event: KliqEvent, ticketTypeId: string) => {
    const type = event.ticketTypes.find((t) => t.id === ticketTypeId);
    try {
      // Paid ticket -> Stripe Checkout. The ticket lands after payment clears.
      if (type && type.priceCents > 0) {
        const { checkoutUrl } = await kliqApi.startTicketCheckout(event.slug, ticketTypeId, 1);
        if (checkoutUrl) {
          window.location.href = checkoutUrl;
          return;
        }
        toast.success("Checkout is only live once the server is connected.");
        return;
      }
      const ticket = await kliqApi.buyTicket(event.slug, ticketTypeId, 1);
      await queryClient.invalidateQueries({ queryKey: ["kliq365", "tickets"] });
      toast.success(`Ticket confirmed — ${ticket.code}`);
    } catch {
      toast.error("Couldn't get that ticket.");
    }
  };

  if (open) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-5">
        <button
          type="button"
          onClick={() => setOpen(null)}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> All events
        </button>

        <div className="overflow-hidden rounded-3xl border border-border bg-card">
          <img src={open.coverUrl} alt={open.title} className="aspect-[16/7] w-full object-cover" />
          <div className="space-y-4 p-5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="rounded-full border border-border px-2.5 py-1">{open.category}</span>
              {open.isOnline && (
                <span className="flex items-center gap-1 rounded-full border border-border px-2.5 py-1">
                  <Wifi className="h-3 w-3" /> Online
                </span>
              )}
            </div>
            <h1 className="font-display text-2xl font-bold text-foreground">{open.title}</h1>
            <p className="text-sm text-muted-foreground">{open.description}</p>

            <div className="grid gap-3 text-sm text-foreground sm:grid-cols-3">
              <span className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" /> {when(open.startsAt)}
              </span>
              <span className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" /> {open.venue}, {open.city}
              </span>
              <span className="flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" /> {open.attendeesCount} / {open.capacity}
              </span>
            </div>

            <div className="flex items-center gap-3 border-t border-border pt-4">
              <Avatar user={open.host} size={36} />
              <div className="text-sm">
                <p className="font-medium text-foreground">{open.host.displayName}</p>
                <p className="text-muted-foreground">Host</p>
              </div>
              <button
                type="button"
                onClick={() => rsvp(open)}
                className={`ml-auto rounded-full px-4 py-2 text-sm font-semibold ${
                  open.rsvped
                    ? "border border-border text-foreground"
                    : "bg-primary text-primary-foreground"
                }`}
              >
                {open.rsvped ? "Going" : "RSVP"}
              </button>
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-sm font-semibold text-foreground">Tickets</h2>
              {open.ticketTypes.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center gap-3 rounded-2xl border border-border p-3"
                >
                  <Ticket className="h-4 w-4 text-primary" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">{t.name}</p>
                    <p className="text-xs text-muted-foreground">{t.remaining} left</p>
                  </div>
                  <span className="ml-auto text-sm font-semibold text-foreground">
                    {money(t.priceCents, open.currency)}
                  </span>
                  <button
                    type="button"
                    disabled={t.remaining === 0}
                    onClick={() => buy(open, t.id)}
                    className="rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-50"
                  >
                    Get
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold text-foreground">Events</h1>
        <p className="text-sm text-muted-foreground">
          Meetups, workshops and live sessions — RSVP or grab a ticket.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              c === category
                ? "bg-primary text-primary-foreground"
                : "border border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {isPending && (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="h-60 animate-pulse rounded-2xl bg-card" />
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {events?.map((e) => (
          <article key={e.id} className="overflow-hidden rounded-2xl border border-border bg-card">
            <button type="button" onClick={() => setOpen(e)} className="block w-full text-left">
              <img
                src={e.coverUrl}
                alt={e.title}
                loading="lazy"
                className="aspect-[16/9] w-full object-cover"
              />
            </button>
            <div className="space-y-2 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-primary">
                {when(e.startsAt)}
              </p>
              <button
                type="button"
                onClick={() => setOpen(e)}
                className="block text-left font-display text-base font-semibold text-foreground"
              >
                {e.title}
              </button>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" /> {e.city}
                <span aria-hidden>·</span>
                {e.attendeesCount} going
              </p>
              <div className="flex items-center gap-2 pt-1">
                <span className="text-sm font-semibold text-foreground">
                  {money(Math.min(...e.ticketTypes.map((t) => t.priceCents)), e.currency)}
                </span>
                <button
                  type="button"
                  onClick={() => rsvp(e)}
                  className={`ml-auto rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                    e.rsvped
                      ? "border border-border text-foreground"
                      : "bg-primary text-primary-foreground"
                  }`}
                >
                  {e.rsvped ? "Going" : "RSVP"}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {tickets && tickets.length > 0 && (
        <section className="space-y-2 rounded-2xl border border-border bg-card p-4">
          <h2 className="font-display text-sm font-semibold text-foreground">Your tickets</h2>
          {tickets.map((t) => (
            <div key={t.id} className="flex items-center gap-3 text-sm">
              <Ticket className="h-4 w-4 text-primary" />
              <span className="text-foreground">{t.eventTitle}</span>
              <span className="text-muted-foreground">{t.ticketTypeName}</span>
              <code className="ml-auto rounded-md bg-muted px-2 py-1 text-xs">{t.code}</code>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
