# USTP Jasaan Inventory | Private local starter
Extract the entire archive including .env. Keep the ZIP private. Never publish .env, the ZIP, credentials or database. The .env file contains a password verifier and is required for this build.
Open Docker Desktop. In this folder run docker compose up --build -d --wait
Visit http://127.0.0.1:3389 and use the separate private credentials file. Change your temporary password immediately. Existing accounts keep their own passwords. Empty inventories receive starter items once. Existing nonempty inventories are left intact.
The 29 sample records have fictional locations and stock quantities. Prices are zero placeholders. Edit each record, enter purchase data and mark verified only after checking the actual asset. Adjust supplies through stock movement. Sample entries count toward totals. Use this version locally for testing only.
3. Admin > Faculty creates faculty accounts. Give temporary credentials privately. Change passwords in Profile.
4. Equipment or Supplies > Register. Record one equipment unit per QR code. Supplies use quantities. View opens item details, editing, stock adjustments and maintenance. Scan a QR with a reader and paste the text into Find by QR code.
5. Faculty > View an item to request or report damage. Admin > Requests selects Released at handover or Rejected. Supplies decrease on release. Faculty requests equipment returns under Requests. Admin confirms the return condition after inspection.
6. Reports includes current acquisition value and activity for a selected month. Use CSV for Excel and browser print for PDF. Refresh to see other users' changes. Alerts appear in the app only.
7. Stop with docker compose down. Preserve the ustp-inventory_records volume. Do not use -v unless deleting the records intentionally. This project is separate from Clearance and Portal.
Alternative for Node.js 24: run node server.cjs from this folder. Same port, separate inventory.db. Use one method at a time.

