# Reflection

## Why I chose this project
I chose this project for two reasons. The first is the capstone itself. The second is a real need: a business owner, who is a Famous Belgian Waffle franchisee, asked for an easier way to handle inventory, sales and order analysis.

The work was already taxing before any analysis began. The store sends photos of its daily report through Facebook Messenger. Someone has to download them, read them and type the numbers into Excel. That alone takes about 2 hours, and the analysis takes another hour, so up to 3 hours every day.

Without good numbers, many decisions were a guess: how many packs of mix and wrappers to order each week, which flavors to keep well stocked and which were slowing down, and whether the store was using more stock than it was selling.

That is what pushed me to create this agent. I want to cut those 3 hours to 15 minutes at most, so the owner can focus on running the store. Famous Belgian Waffle is the pilot. If it succeeds, it can expand to the owner's other franchise brands.

## What surprised me
I expected building the AI agent to be the hard part. It was challenging, but preparing the data took even more time.

The reports are handwritten, and each crew member writes them differently. In our first test, the AI read 10 daily reports, and only 2 matched in full. Every page had to be validated and cleaned before the app could use it.

I learned to check the data before building anything on top of it.

## The decisions I am most confident about
I am most confident about two decisions.

The first is starting with one store instead of all the brands. A proof of concept matters because we can pilot it with a single brand, improve it, and only then expand to the other franchise brands.

The second is letting the owner decide. The app suggests the order but never places it. This is our human in the loop: the owner checks every order before placing it, to make sure it is correct.

## What I would do differently
If I started again, I would check the handwritten reports before building the app. Every photo has a hard copy, so if a picture was not clear, I could have rescanned it first. The crew use different phones, so the quality of the photos is not consistent.

I would also confirm the lot sizes with the franchisor earlier, because the order suggestion is only accurate and usable if the pack sizes are right.

## What success looks like
I will call this a success when the owner uses it every day without my help, and when the work that takes up to 3 hours today takes no more than 15 minutes. The order suggestion must also be good enough that the owner only needs to review it, not redo it.

Most important is the owner's own feedback on whether it really helps the operation. That goes beyond the numbers, and it is sometimes subjective.

The capstone version already handles the sales questions, the reports and the order suggestion. The photos still have to be read and checked outside the app. So the first thing I want to build next is a page where the store crew can upload the daily report from their phones, and the database updates after the owner confirms it.

Once it runs well in this store for 4 weeks, I want to bring it to the owner's other franchise brands.
