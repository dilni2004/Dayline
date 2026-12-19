"use client";

import CalendarPage from "./CalendarPage";
import PlansPage from "./PlansPage";
import HealthPage from "./HealthPage";
import MoneyPage from "./MoneyPage";
import FamilyPage from "./FamilyPage";
import LibraryPage from "./LibraryPage";
import JournalPage from "./JournalPage";

export type OtherView = "calendar" | "plans" | "health" | "money" | "family" | "library" | "journal";

/** Every page except Today. */
export default function OtherPage({ view }: { view: OtherView }) {
  switch (view) {
    case "calendar":
      return <CalendarPage />;
    case "plans":
      return <PlansPage />;
    case "health":
      return <HealthPage />;
    case "money":
      return <MoneyPage />;
    case "family":
      return <FamilyPage />;
    case "library":
      return <LibraryPage />;
    case "journal":
      return <JournalPage />;
  }
}
