import type { Dispatch, SetStateAction } from "react";
import { AdminRowMenu } from "@/components/admin-row-menu";
import { AdminSegmented } from "@/components/admin-segmented";
import { weekdayOptions } from "@/components/admin-reservations/settings";
import type { ReservationSettings } from "@/types/reservation";

type SettingsAvailabilityTabProps = {
  regenerateWeeklySlotAvailability: () => void;
  selectedAvailabilitySlots: string[];
  selectedAvailabilityWeekday: number;
  setSelectedAvailabilityWeekday: Dispatch<SetStateAction<number>>;
  setShowCopyConfigModal: Dispatch<SetStateAction<boolean>>;
  settings: ReservationSettings;
  slotReservationCountsByWeekdayTime: Map<string, number>;
  toggleWeeklySlotAvailability: (weekday: number, time: string) => void;
};

/** Impostazioni › Fasce orarie: per ogni giorno, le fasce aperte o chiuse. */
export function SettingsAvailabilityTab({
  regenerateWeeklySlotAvailability,
  selectedAvailabilitySlots,
  selectedAvailabilityWeekday,
  setSelectedAvailabilityWeekday,
  setShowCopyConfigModal,
  settings,
  slotReservationCountsByWeekdayTime,
  toggleWeeklySlotAvailability,
}: SettingsAvailabilityTabProps) {
  const disabled = settings.weeklyDisabledSlots[String(selectedAvailabilityWeekday)] ?? [];

  return (
    <div className="admin-set-groups">
      <div className="admin-daybar">
        <AdminSegmented
          label="Giorno della settimana"
          value={String(selectedAvailabilityWeekday)}
          options={weekdayOptions.map((day) => ({ value: String(day.key), label: day.label }))}
          onChange={(value) => setSelectedAvailabilityWeekday(Number(value))}
        />
        <AdminRowMenu
          label="Altre azioni delle fasce orarie"
          items={[
            { label: "Duplica configurazione", onSelect: () => setShowCopyConfigModal(true) },
            {
              label: "Ripristina configurazione standard",
              onSelect: regenerateWeeklySlotAvailability,
            },
          ]}
        />
      </div>

      <section className="admin-set-group">
        <h3>Le fasce chiuse non si possono prenotare dal sito</h3>
        <ul className="admin-list admin-list-card">
          {selectedAvailabilitySlots.length === 0 ? (
            <li>
              <span className="admin-list-sub">Nessuna fascia: controlla gli Orari.</span>
            </li>
          ) : (
            selectedAvailabilitySlots.map((slotTime) => {
              const isEnabled = !disabled.includes(slotTime);
              const booked =
                slotReservationCountsByWeekdayTime.get(
                  `${selectedAvailabilityWeekday}|${slotTime}`,
                ) ?? 0;
              return (
                <li key={slotTime}>
                  <span className="admin-time">{slotTime}</span>
                  <span className="admin-list-grow admin-list-sub">
                    {booked > 0 ? "già prenotato" : isEnabled ? "" : "chiusa"}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    className="admin-switch"
                    aria-checked={isEnabled}
                    aria-label={`Fascia delle ${slotTime} aperta`}
                    onClick={() =>
                      toggleWeeklySlotAvailability(selectedAvailabilityWeekday, slotTime)
                    }
                  />
                </li>
              );
            })
          )}
        </ul>
        <p className="admin-set-note">
          Le prenotazioni già fatte restano valide anche se chiudi la loro fascia.
        </p>
      </section>
    </div>
  );
}
