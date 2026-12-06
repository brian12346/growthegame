import { ACCESS_LABELS } from "@/lib/facility";
import {
  BOOKING,
  FEE,
  LIMITS,
  SUGGEST_ACCESS,
  SURFACES,
  type SuggestedChanges,
} from "@/lib/suggestion-options";

export const input =
  "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-sprout focus:ring-2 focus:ring-sprout/30";
const label = "block text-sm font-medium text-gray-700";
const hint = "mt-1 text-xs text-gray-500";

/**
 * The court details players can fill in or correct. `current` pre-fills the
 * form; hidden "was_" fields let the server keep only what changed.
 */
export default function CourtFields({ current = {} }: { current?: SuggestedChanges }) {
  const was = (k: keyof SuggestedChanges) => (
    <input type="hidden" name={`was_${k}`} value={current[k] === undefined ? "" : String(current[k])} />
  );
  return (
    <div className="space-y-8">
      <Section title="The courts">
        <div>
          <label htmlFor="name" className={label}>Name</label>
          <input id="name" name="name" defaultValue={current.name} maxLength={LIMITS.name} placeholder="e.g. Roger Williams Park Tennis Courts" className={input} />
          {was("name")}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="court_count" className={label}>Number of courts</label>
            <input id="court_count" name="court_count" type="number" inputMode="numeric" min={1} max={LIMITS.courts} defaultValue={current.court_count} className={input} />
            {was("court_count")}
          </div>
          <div>
            <label htmlFor="lighted_count" className={label}>Courts with lights</label>
            <input id="lighted_count" name="lighted_count" type="number" inputMode="numeric" min={0} max={LIMITS.courts} defaultValue={current.lighted_count} className={input} />
            {was("lighted_count")}
          </div>
          <div>
            <label htmlFor="surface" className={label}>Surface</label>
            <select id="surface" name="surface" defaultValue={current.surface ?? ""} className={input}>
              <option value="">Not sure</option>
              {Object.entries(SURFACES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            {was("surface")}
          </div>
          <div>
            <label htmlFor="access" className={label}>Who can play</label>
            <select id="access" name="access" defaultValue={current.access ?? ""} className={input}>
              <option value="">Not sure</option>
              {SUGGEST_ACCESS.map((a) => <option key={a} value={a}>{ACCESS_LABELS[a]}</option>)}
            </select>
            {was("access")}
          </div>
        </div>
      </Section>

      <Section title="Hours and getting a court">
        <div>
          <label htmlFor="hours" className={label}>Hours</label>
          <input id="hours" name="hours" defaultValue={current.hours} maxLength={LIMITS.hours} placeholder="e.g. Mon-Fri 7 a.m.-10 p.m.; Sat-Sun 8 a.m.-8 p.m." className={input} />
          <p className={hint}>Include lights-out time if the courts are lit.</p>
          {was("hours")}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="booking" className={label}>How do you get a court?</label>
            <select id="booking" name="booking" defaultValue={current.booking ?? ""} className={input}>
              <option value="">Not sure</option>
              {Object.entries(BOOKING).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            {was("booking")}
          </div>
          <div>
            <label htmlFor="fee" className={label}>Cost</label>
            <select id="fee" name="fee" defaultValue={current.fee ?? ""} className={input}>
              <option value="">Not sure</option>
              {Object.entries(FEE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            {was("fee")}
          </div>
        </div>
        <div>
          <label htmlFor="reservation_url" className={label}>Reservation link</label>
          <input id="reservation_url" name="reservation_url" type="url" inputMode="url" defaultValue={current.reservation_url} maxLength={LIMITS.url} placeholder="https://" className={input} />
          {was("reservation_url")}
        </div>
        <div>
          <label htmlFor="booking_notes" className={label}>Booking details</label>
          <textarea id="booking_notes" name="booking_notes" rows={3} defaultValue={current.booking_notes} maxLength={LIMITS.booking_notes} placeholder="e.g. Book up to 7 days ahead. Residents $5/hour, others $10. 1-hour limit when people are waiting." className={input} />
          {was("booking_notes")}
        </div>
      </Section>

      <Section title="Contact">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="website" className={label}>Website</label>
            <input id="website" name="website" type="url" inputMode="url" defaultValue={current.website} maxLength={LIMITS.url} placeholder="https://" className={input} />
            {was("website")}
          </div>
          <div>
            <label htmlFor="phone" className={label}>Phone</label>
            <input id="phone" name="phone" type="tel" defaultValue={current.phone} maxLength={LIMITS.phone} className={input} />
            {was("phone")}
          </div>
        </div>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-4">
      <legend className="mb-3 font-display text-lg font-semibold text-ink">{title}</legend>
      {children}
    </fieldset>
  );
}

export function NoteField({ placeholder }: { placeholder: string }) {
  return (
    <div>
      <label htmlFor="note" className={label}>Anything else?</label>
      <textarea id="note" name="note" rows={3} maxLength={LIMITS.note} placeholder={placeholder} className={input} />
    </div>
  );
}
