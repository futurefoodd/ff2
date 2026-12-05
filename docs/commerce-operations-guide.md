# Commerce Operations Guide

This guide recommends where staff should view and update orders, inventory, invoices, receipts, and delivery status in the application.

## Recommended systems

| Area | Where staff view or update it | System of record |
| --- | --- | --- |
| Orders | A protected **Orders** page in the website admin area. Staff manage fulfilment details there; payment status is updated from Stripe webhooks. | Supabase |
| Inventory | A protected **Inventory** page in the website admin area. Staff record incoming stock, damage, returns, and corrections there. The storefront reads available stock from Supabase. | Supabase |
| Invoices and receipts | Stripe sends and stores payment receipts. Create customer invoices in Stripe when needed. Use accounting software or MyInvois for bookkeeping and Malaysian e-Invoice requirements, as applicable. | Stripe for payment documents; accounting software/MyInvois for accounting and tax records |
| Delivery status | Staff update delivery information on the order in the admin area. Store the courier, tracking number, and status in Supabase; courier updates can be integrated later. | Supabase |

Google Sheets or Excel should be used for exports and reporting, not as a second place to manually maintain live orders or stock. Keeping one operational source of truth helps prevent mismatches between the storefront, orders, and inventory.

## Excel export options

The admin area can offer exports from Supabase for staff who need to analyse or share operational data in Excel:

- **Orders export:** CSV or XLSX with order number, date, customer, line items, quantities, totals, payment status, fulfilment status, courier, and tracking number.
- **Inventory export:** CSV or XLSX with product/SKU, on-hand quantity, reserved quantity, available quantity, reorder level, and last updated time.
- **Date and status filters:** Allow staff to export a date range or selected statuses instead of downloading every record.
- **Scheduled reports:** If useful later, send a daily or weekly export to an authorised storage location or email recipient.
- **Import workflow:** For bulk stock counts, provide a reviewed import that validates product IDs/SKUs and records each adjustment with a reason and timestamp. Do not silently overwrite stock from an edited spreadsheet.

CSV is the simplest first option and opens in Excel. XLSX is useful when exports need multiple sheets, formatted columns, or summary totals. Exports should include only the fields the recipient needs and be limited to authorised admin users.

## Production infrastructure and estimated costs

The following is a small-production baseline for the current React storefront/admin, Express backend, Supabase database, Stripe integration, and occasional Google Sheets reporting or sync. It assumes a single Malaysian/Singapore-region application server, low-to-moderate traffic, and no high availability requirement. Prices are budget estimates in Malaysian ringgit (RM), converted at approximately USD 1 = RM 4.18 on 5 December 2026. Provider bills may use a different exchange rate and can include tax or card conversion fees.

### Recommended DigitalOcean setup

| Item | Production choice | Estimated cost |
| --- | --- | ---: |
| Application server | DigitalOcean Basic Droplet, 1 vCPU, 2 GiB RAM, 50 GiB SSD, Singapore region. Run the Node.js/Express API and scheduled sync worker; serve the built React app from the same host if desired. | RM 50/month (USD 12) |
| Supabase database and platform | Supabase Pro, first project, including daily backups retained for 7 days. | RM 105/month (USD 25) |
| Domain | One custom domain; budget allowance, billed annually. Actual renewal price depends on the domain ending and registrar. | RM 60/year (about RM 5/month) |
| HTTPS certificate | Let's Encrypt, automatically renewed. | RM 0 |
| Google Sheets API | API usage for a low-volume sync is budgeted at zero; observe Google API quotas. | RM 0 |
| **Estimated recurring total** | Before tax, excess usage, and optional backup add-ons. | **About RM 160/month** |

[DigitalOcean's Droplet pricing](https://www.digitalocean.com/pricing/droplets) lists the 2 GiB Basic Droplet at USD 12/month with 50 GiB SSD and 2,000 GiB transfer included. [Supabase Pro pricing](https://supabase.com/pricing) starts at USD 25/month and includes 8 GB database disk, 250 GB egress, and daily backups retained for 7 days. [Let's Encrypt certificates](https://letsencrypt.org/docs/faq/) are free. These included limits are not unlimited; extra usage can add charges.

### AWS comparison

| AWS option | Approximate compute specs | Estimated server cost | Estimated total with Supabase Pro and domain allowance |
| --- | --- | ---: | ---: |
| Lightsail Linux bundle | 2 vCPU, 2 GB RAM; fixed-price bundle | About RM 42/month (USD 10) at the published bundle price; confirm regional availability and price before launch. | About RM 152/month |
| EC2 `t4g.small` in Singapore | 2 vCPU, 2 GiB RAM; add 20 GiB EBS and a public IPv4 address | About RM 87/month (USD 20.73) before data transfer and taxes. | About RM 197/month |

AWS EC2 estimate uses USD 15.48/month compute, approximately USD 1.60/month for 20 GiB gp3 storage, and USD 3.65/month for one in-use public IPv4 address. See [EC2 On-Demand pricing](https://aws.amazon.com/ec2/pricing/on-demand/) and [AWS public IPv4 pricing](https://aws.amazon.com/vpc/pricing/). EC2 billing has more separate line items than a bundled VM, so monitor storage, data transfer, snapshots, and IPv4 usage. Lightsail is the simpler AWS comparison, but confirm the price for the deployment region.

### Optional and usage-based costs

- **DigitalOcean Droplet backups:** Add a provider-managed backup allowance if required; get the current charge in the control panel before enabling it. Supabase Pro already includes daily database backups, but those do not back up the application server or uploaded files stored outside Supabase.
- **Supabase overages:** Additional database disk, egress, storage, users, or compute may increase the Pro bill. Review actual use in the Supabase cost dashboard.
- **Email, monitoring, object storage, and Google Workspace:** Not included because this guide does not currently require a paid provider for them. Add a line item if the deployment chooses one.
- **Stripe fees, courier charges, accounting software, and Malaysian e-Invoice services:** These are transaction or business-operation costs, not fixed server infrastructure, and are excluded from the monthly total.
- **Tax and currency conversion:** Totals exclude applicable tax and payment-provider foreign-exchange fees. Treat the amounts as planning estimates, not a quote.

For the first production deployment, use the DigitalOcean 2 GiB Droplet for the app/API and sync worker, Supabase Pro for the database, a custom domain, and Let's Encrypt HTTPS. Review memory, CPU, database size, and egress after launch before scaling up.

## Current application notes

The Supabase schema already includes products, stock quantities, orders, order items, and Stripe Checkout Session and PaymentIntent references. The storefront checkout is still a demo, so it must be connected to order creation, stock reservation, Stripe webhooks, and the admin workflows before this setup is operational. The stock schema tracks on-hand and reserved quantities; a stock movement history should be added so adjustments remain auditable.
