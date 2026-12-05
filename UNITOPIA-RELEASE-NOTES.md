# Unitopia – Release-Kandidat Permission-Struktur

Stand: 05.12.2026
Basis: `Homepage(2).zip` und `Supabase Snippet Untitled query (4)(1).csv`.

## Arbeitsschritt 1 – Homepage

Umgesetzt:
- Permission-Editor auf die zuletzt festgelegten Bereiche und Funktionsrechte umgestellt.
- Alte/entfallene Einzelrechte (AfA anlegen/bearbeiten/löschen, Rechnungen löschen, Mahnungen erstellen, allgemeines Buchungen löschen) aus dem Editor entfernt.
- Rechnungen bearbeiten ausdrücklich als „Rechnungen bearbeiten und stornieren“ benannt.
- Eingangsrechnungen erstellen und Kunden erstellen korrekt benannt.
- Bereichsrechte mit „Zugriff geben“ beschriftet; separater Zugang zur Buchhaltungsseite bleibt bestehen.
- Aufträge der Freigabe `acc.bookkeeping.view` zugeordnet.
- Sozialamt / Berichte für alle Rollen ausgeblendet.
- Rechnungen löschen und AfA-Schreibaktionen für Mitarbeiter nicht mehr als Funktionsrechte angeboten.
- Stornorechnung kann mit `acc.invoices.edit` erstellt werden; Korrekturrechnung benötigt `acc.invoices.create`.
- Versand von Rechnungen/Angeboten in der Edge Function anhand der passenden Erstellfreigabe geprüft.
- Automatische Kunden-/Angebotserstellung aus einer Anfrage prüft nun zusätzlich beide Erstellfreigaben und umgeht diese nicht mehr.

## Arbeitsschritt 2 – Supabase-Migration vorbereitet

Datei: `supabase/migrations/20261205_unitopia_permissions_v2.sql`

Die Migration wurde NICHT ausgeführt. Sie ersetzt die im Export nachgewiesenen Policies für:
- `inquiries`
- `inquiry_notes`
- `acc_records`
- `device_intakes`

Sie verwendet die bestätigten Spalten und Tabellen aus dem Export. Sie setzt `has_permission()`/`is_admin()` mit leerem `search_path` neu und vergibt EXECUTE nur an `authenticated`.

## Wichtige offene Freigabe-/Testpunkte vor Produktivbetrieb

1. Migration zuerst auf einer Staging-Kopie testen. Die CSV ist eine Bestandsaufnahme, kein Live-Zugriff; tatsächlicher aktueller Datenbankzustand kann sich seit dem Export verändert haben.
2. Storage-Bucket `acc-docs`: Export zeigt derzeit eine einzige Admin-Policy. Die Objektpfade/Namenskonventionen sind aus dem Export nicht ersichtlich. Daher wurde diese Policy bewusst NICHT automatisch ersetzt. Vor granularen Datei-Rechten müssen die tatsächlichen Objektpfade geprüft werden.
3. `acc_log` bleibt Admin-only. Eine Mitarbeiterfreigabe für Änderungsprotokolle wurde nicht festgelegt.
4. Edge Function `dunning-run` bleibt für manuelle Ausführung Admin-only; automatischer Aufruf per Cron-Secret bleibt getrennt. Es gibt keine eigene Mahnwesen-Aktionspermission in der festgelegten Liste.
5. Realtime: Der Export bestätigt, dass `profiles` bereits in `supabase_realtime` veröffentlicht ist. Der Browser-Listener ist vorhanden. Realtime-/Redirect-Verhalten muss nach Bereitstellung mit zwei aktiven Sitzungen getestet werden.
6. Die Datenbankmigration und Edge Functions müssen in Supabase bereitgestellt werden. Das wurde hier nicht ausgeführt.

## Tests in dieser Arbeitsumgebung

- `node --check admin.js`: bestanden
- `node --check buchhaltung.js`: bestanden
- `node --check annahme.js`: bestanden
- Statische Prüfung der geänderten Permission-Schlüssel: durchgeführt
- SQL gegen eine echte Supabase-Datenbank: NICHT ausgeführt
- Edge Functions mit Deno/Supabase: NICHT live ausgeführt
- RLS-/Realtime-Tests mit echten Mitarbeiterkonten: NICHT durchgeführt

## Sicherheitshinweis

Dieser ZIP-Stand ist ein Release-Kandidat mit vorbereiteter Migration, keine bestätigte Produktivfreigabe. Die Migration darf erst nach Staging-Tests und Datenbank-Backup in Produktion eingespielt werden.
