/* ============================================================
   DATA
   ============================================================ */
/* --- STATIC PRODUCTS COMMENTED OUT — add products dynamically instead ---
const PRODUCTS = [
  {id:'p1', name:`The Aurelia Necklace Set`, cat:'necklaces', price:2499, badge:'Bestseller', jewel:'necklace', image:'images/1.png', anglesImage:'images/2.png', has3D:true, desc:'Handcrafted 22k gold-plated chain featuring radiant rose heart crystal pendant with matching floral bow bracelet.'},
  {id:'p2', name:`The Ishaani Choker`, cat:'necklaces', price:2199, badge:'New', jewel:'necklace', image:'images/2.png', desc:'Elegant choker design with intricate detailing and shimmering stones.'},
  {id:'p3', name:`The Meera Jhumka Earrings`, cat:'earrings', price:1299, badge:'Bestseller', jewel:'earrings', image:'images/3.png', desc:'Traditional jhumka earrings with hand-finished gold polish.'},
  {id:'p4', name:`The Nazia Chandbali Earrings`, cat:'earrings', price:1499, badge:null, jewel:'earrings', image:'images/4.png', desc:'Moon-shaped chandbali with sparkling crystal accents.'},
  {id:'p5', name:`Rani Kada, Set of 2`, cat:'bangles', price:1899, badge:'Trending', jewel:'bangle', image:'images/1.png', desc:'Regal kada bangles with gemstone detailing, sold as a pair.'},
  {id:'p6', name:`The Simran Kangan`, cat:'bangles', price:1599, badge:null, jewel:'bangle', image:'images/2.png', desc:'Delicate kangan bangle set with sparkling stone border.'},
  {id:'p7', name:`The Zara Solitaire Ring`, cat:'rings', price:999, badge:'New', jewel:'ring', image:'images/3.png', desc:'Signature solitaire brilliance in pure 2-micron gold polish.'},
  {id:'p8', name:`The Meher Floral Ring`, cat:'rings', price:1099, badge:null, jewel:'ring', image:'images/4.png', desc:'Floral motif ring with hand-set stone detailing.'},
  {id:'p9', name:`The Noor Tennis Bracelet`, cat:'bracelets', price:1399, badge:'Bestseller', jewel:'bracelet', image:'images/1.png', desc:'Classic tennis bracelet with continuous crystal line.'},
  {id:'p10', name:`The Alia Charm Bracelet`, cat:'bracelets', price:1199, badge:null, jewel:'bracelet', image:'images/2.png', desc:'Charm bracelet with gold-finished decorative pendants.'},
];
const FEATURED_IDS = ['p1','p3','p5','p7','p9'];
--- END STATIC PRODUCTS --- */
const PRODUCTS = []; // populated dynamically
const FEATURED_IDS = [];
const CATEGORIES = [
  {id:'earrings', name:'Earrings', jewel:'earrings', blurb:`For the ears that hold court.`},
  {id:'necklaces', name:'Necklaces', jewel:'necklace', blurb:`Something for the collarbone to remember.`},
  {id:'bangles', name:'Bangles', jewel:'bangle', blurb:`A little noise with every gesture.`},
  {id:'rings', name:'Rings', jewel:'ring', blurb:`Small stone, loud statement.`},
  {id:'bracelets', name:'Bracelets', jewel:'bracelet', blurb:`The everyday kind of special.`},
];
window.PRODUCTS = PRODUCTS;
window.FEATURED_IDS = FEATURED_IDS;
window.CATEGORIES = CATEGORIES;
const STORE_CONFIG = Object.assign({
  phone: '+91 00000 00000',
  whatsapp: '910000000000',
  email: 'hello@ajoracollection.in',
  hours: 'Mon–Sat, 10am–7pm',
  instagram: 'https://instagram.com/ajoracollection',
  facebook: 'https://facebook.com/ajoracollection',
  pinterest: 'https://pinterest.com/ajoracollection'
}, window.AJORA_STORE_CONFIG || {});
window.STORE_CONFIG = STORE_CONFIG;
const TESTIMONIALS = [
  {name:'Priya S.', city:'Ludhiana', quote:`Wore the Aurelia set to my cousin's sangeet — three people asked where it was from before I'd even sat down.`},
  {name:'Ananya R.', city:'Delhi', quote:`Didn't expect artificial jewellery to feel this substantial. The kada has real weight to it.`},
  {name:'Meher K.', city:'Pune', quote:`Ordered at midnight, wore it to a wedding two days later. Dispatch was faster than the invite.`},
];
const FAQS = [
  {q:`Do you offer Cash on Delivery?`, a:`Yes — COD is available across India on orders under ₹5,000. Prepaid orders get priority dispatch.`},
  {q:`Will the gold plating fade?`, a:`Our signature 2-micron gold polish is built to outlast a wedding season with normal wear. Avoid perfume and water directly on the piece for the longest life.`},
  {q:`What's your return window?`, a:`7 days from delivery, unworn and in original packaging. Earrings are excluded for hygiene reasons unless defective.`},
  {q:`How do I track my order?`, a:`Use the Track Order page with the ID from your confirmation email or SMS — no account needed.`},
  {q:`Do you ship outside India?`, a:`Not yet — we're currently focused on serving customers across India, with international shipping on the way.`},
  {q:`How do I know my size for a bangle?`, a:`Check the size guide on each product page, or message us your wrist measurement on WhatsApp and we'll recommend a fit.`},
];
const POLICY = {
  shipping: {
    title: 'Shipping & Delivery Policy',
    updated: 'Last Updated: December 2026',
    intro: 'This Shipping & Delivery Policy explains how Ajora Collection processes, packages, dispatches, and delivers orders placed on our website across India. By completing a purchase with Ajora Collection, you acknowledge and agree to the shipping terms, timelines, and delivery procedures detailed below.',
    sections: [
      {
        heading: '1. Serviceable Locations & Coverage',
        paragraphs: [
          'Ajora Collection currently ships to over 19,000 serviceable PIN codes across India, including all major metropolitan cities, Tier-2 and Tier-3 towns, and select rural territories served by our logistics partners. At this time, we do not offer international shipping outside India; orders specifying non-Indian delivery addresses cannot be processed.',
          'Before placing an order, customers are advised to enter an accurate 6-digit Indian PIN code and complete street address, including house/flat number, building name, landmark, city, and state. Orders placed for non-serviceable remote PIN codes may be cancelled with a full refund or redirected to an alternative serviceable address upon customer confirmation.'
        ]
      },
      {
        heading: '2. Order Processing & Dispatch Timelines',
        paragraphs: [
          'Every piece of Ajora Collection artificial jewellery undergoes a multi-point manual quality inspection—checking plating finish, clasp security, stone setting, and anti-tarnish packaging—prior to dispatch.',
          'Standard orders are processed and handed over to our courier partners within 24 to 48 business hours of order confirmation. Orders placed on Sundays, public holidays, or after 4:00 PM IST on Saturdays are processed on the next working business day.'
        ],
        bullets: [
          'Prepaid Orders (UPI, Credit/Debit Card via Razorpay): Prioritised for immediate verification and fastest dispatch.',
          'Cash on Delivery (COD) Orders: May undergo an automated phone, SMS, or WhatsApp confirmation check before dispatch to prevent fraudulent or accidental bookings.',
          'Festive & Sale Periods: During major Indian festive seasons (Diwali, Karwa Chauth, Raksha Bandhan, Wedding Season) or flash sales, dispatch may take up to 3–4 business days due to high order volumes.'
        ]
      },
      {
        heading: '3. Estimated Delivery Timeframes',
        paragraphs: [
          'Once dispatched from our Ludhiana, Punjab fulfilment studio, estimated transit times depend on the destination zone and courier network conditions:'
        ],
        bullets: [
          'Punjab, Chandigarh & Delhi NCR: 2 to 4 business days.',
          'Major Metro Cities (Mumbai, Bengaluru, Hyderabad, Chennai, Kolkata, Pune, Ahmedabad): 3 to 5 business days.',
          'Rest of India (Tier-2 & Tier-3 cities): 4 to 7 business days.',
          'North-East India, Jammu & Kashmir, Ladakh, and Island Territories: 6 to 9 business days.'
        ]
      },
      {
        heading: '4. Shipping Charges & Complimentary Delivery',
        paragraphs: [
          'We offer transparent, flat-rate shipping across India with no hidden packaging or handling surcharges at checkout:'
        ],
        bullets: [
          'Orders of ₹999 or above (after applicable product discounts): Complimentary Free Standard Shipping across India.',
          'Orders below ₹999: Flat ₹79 shipping fee, automatically calculated and displayed prior to payment confirmation.',
          'Shipping fees paid on an order are non-refundable unless the entire order is cancelled prior to dispatch or arrives damaged/incorrect due to our error.'
        ]
      },
      {
        heading: '5. Packaging Standards & Tamper-Evident Seals',
        paragraphs: [
          'All jewellery is packed inside protective cushioned boxes or anti-tarnish pouches sealed within tamper-evident waterproof courier flyers. If you receive a parcel whose outer seal is visibly torn, crushed, opened, or tampered with at the time of delivery, please refuse delivery immediately and notify us at hello@ajoracollection.in with photographs so we can investigate with the carrier and arrange a replacement.'
        ]
      },
      {
        heading: '6. Order Tracking & Delivery Notifications',
        paragraphs: [
          'Immediately upon placing an order, you are assigned a unique Ajora Order ID (for example, AJR-XXXXXXXXXX). You can monitor live order progress—Order Placed, Confirmed, Packed, Shipped, Out for Delivery, and Delivered—at any time on our Track Order page without creating an account.',
          'Where email or WhatsApp notifications are enabled, dispatch updates and confirmations are sent to the contact details provided at checkout. Please ensure your mobile number and email address are entered accurately.'
        ]
      },
      {
        heading: '7. Delivery Attempts, Re-Attempts & Return to Origin (RTO)',
        paragraphs: [
          'Our logistics partners make up to three (3) delivery attempts at the address provided. If the recipient is unavailable, unreachable by phone, or refuses delivery on all attempts, the shipment will be marked as Return to Origin (RTO) and returned to our studio.',
          'For prepaid orders returned due to incorrect address or repeated unavailability, customers may choose either re-dispatch (subject to a ₹79 re-shipping fee) or a refund of the product value after deducting forward and return logistics charges. Repeated refusal of COD orders may result in COD privileges being disabled for future purchases.'
        ]
      },
      {
        heading: '8. Delays Beyond Our Control (Force Majeure)',
        paragraphs: [
          'While we partner with reliable national courier networks, delivery timelines are estimates rather than guaranteed deadlines. Ajora Collection shall not be held liable for transit delays caused by severe weather, floods, strikes, regional restrictions, natural disasters, or courier operational disruptions. In the event of an unusual delay exceeding 10 business days, please contact our support team and we will escalate the shipment with the carrier.'
        ]
      },
      {
        heading: '9. Address Modifications & Split Shipments',
        paragraphs: [
          'Requests to modify a delivery address or phone number can only be accommodated before the order status moves to "Packed" or "Shipped". Once a shipping label is generated, address changes cannot be guaranteed. Multi-item orders are generally shipped together in a single parcel; however, Ajora Collection reserves the right to split shipments at no additional cost to you when required for faster fulfilment.'
        ]
      },
      {
        heading: '10. Shipping Support & Contact',
        paragraphs: [
          'For any shipping inquiry, delayed parcel, or delivery assistance, write to hello@ajoracollection.in with your Order ID and registered mobile number. Our fulfilment support team responds within 24 business hours (Monday to Saturday, 10:00 AM – 7:00 PM IST).'
        ]
      }
    ]
  },
  returns: {
    title: 'Return, Exchange & Refund Policy',
    updated: 'Last Updated: December 2026',
    intro: 'At Ajora Collection, we stand behind the craftsmanship and finish of every artificial jewellery piece we ship. Because jewellery is a personal, delicate, and hygiene-sensitive category, we maintain a clear, fair, and transparent 7-day Return, Exchange & Refund Policy designed to protect both our customers and product quality.',
    sections: [
      {
        heading: '1. Return Eligibility Window',
        paragraphs: [
          'Eligible products may be returned or exchanged within seven (7) calendar days from the date of delivery as recorded by our courier partner. Return requests raised after 7 days from delivery cannot be accepted under any circumstances.',
          'To qualify for a return or exchange, the item must meet all of the following conditions:'
        ],
        bullets: [
          'The jewellery must be completely unworn, unused, unwashed, and free of perfume, sweat, cosmetics, or scratches.',
          'All original tags, price labels, protective pouches, cushion inserts, boxes, and promotional freebies (if any) must be returned intact.',
          'The item must pass our studio Quality Check (QC) upon arrival.'
        ]
      },
      {
        heading: '2. Non-Returnable & Hygiene-Restricted Items',
        paragraphs: [
          'In the interest of personal hygiene and customer safety, certain categories are strictly non-returnable unless they arrive physically damaged, broken, or incorrect:'
        ],
        bullets: [
          'Earrings, Jhumkas, Studs, Hoops, Nose Pins, and Ear Cuffs (strictly non-returnable for hygiene reasons once delivered, unless defective or damaged on arrival).',
          'Customised, personalised, or made-to-order jewellery pieces.',
          'Items marked "Final Sale", "Clearance", or purchased during special non-returnable promotional events.',
          'Products showing signs of wear, water/perfume exposure, missing stones caused after delivery, or altered clasps.'
        ]
      },
      {
        heading: '3. Mandatory Unboxing Video for Damaged, Defective, or Missing Items',
        paragraphs: [
          'If your order arrives damaged in transit, defective, or missing an item, you must notify us within 48 hours of delivery at hello@ajoracollection.in along with a clear, continuous, unedited 360-degree unboxing video.',
          'The unboxing video must begin from the sealed outer courier parcel clearly showing the shipping label and Order ID, continuing uninterrupted through opening the box and inspecting the jewellery. Edited, paused, or post-opening clips cannot be accepted for transit damage or missing-item claims. Verified claims receive a free priority replacement or a 100% refund at no extra cost.'
        ]
      },
      {
        heading: '4. How to Initiate a Return or Exchange',
        paragraphs: [
          'Follow these steps to raise a return or exchange request within the eligible window:'
        ],
        bullets: [
          'Step 1: Email hello@ajoracollection.in or submit the Contact Us form with your Order ID, item name, reason for return, and clear photos/unboxing video.',
          'Step 2: Our support team reviews your request within 24–48 business hours and confirms eligibility.',
          'Step 3: For serviceable PIN codes, we arrange a reverse courier pickup within 2–4 business days. Where reverse pickup is unavailable, you may self-ship the parcel via India Post or a tracked courier to our Ludhiana studio (self-shipping reimbursement up to ₹100 is provided as store credit upon sharing the courier receipt).',
          'Step 4: Once received at our studio, the item undergoes Quality Inspection within 48 business hours.'
        ]
      },
      {
        heading: '5. Quality Inspection & Rejection Grounds',
        paragraphs: [
          'All returned parcels are inspected under video recording at our Ludhiana warehouse. If an item fails quality inspection—for example, due to wear marks, tarnishing from perfume/moisture, missing components, or returning a different item—the return will be declined. In such cases, the item can be shipped back to the customer at the customer’s shipping expense.'
        ]
      },
      {
        heading: '6. Refund Timelines & Methods',
        paragraphs: [
          'Once your returned item passes our Quality Check (or a pre-dispatch cancellation is approved), refunds are initiated within 2 business days and reflect as follows:'
        ],
        bullets: [
          'Prepaid Orders (Razorpay UPI / Credit Card / Debit Card / NetBanking): Refunded directly to the original payment source within 5 to 7 business days, subject to your bank or card issuer’s settlement cycle.',
          'Cash on Delivery (COD) Orders: Since COD payments are collected in cash by the courier, refunds are issued either as instant Ajora Store Credit or via NEFT/IMPS/UPI bank transfer within 5 to 7 business days after you provide verified bank/UPI details.',
          'Original shipping charges (₹79 on orders under ₹999) are non-refundable unless the return is due to a damaged, defective, or wrong product sent by Ajora Collection.'
        ]
      },
      {
        heading: '7. Exchanges & Size Swaps',
        paragraphs: [
          'Need a different bangle or ring size? Subject to stock availability, you may request one free size exchange per eligible item within 7 days of delivery. If the requested size is out of stock, you may select another item of equal value (paying any price difference) or opt for store credit / refund per Section 6.'
        ]
      },
      {
        heading: '8. Order Cancellations',
        paragraphs: [
          'You may request cancellation of an order at any time before it is marked "Packed" or "Shipped" by emailing hello@ajoracollection.in with your Order ID. Once an order has been dispatched, it cannot be cancelled in transit and must follow the standard return process after delivery.',
          'Ajora Collection reserves the right to cancel any order in full or part due to stock exhaustion, pricing/technical errors, unserviceable PIN codes, or suspected fraudulent activity. Any prepaid amount paid for a merchant-cancelled order is refunded 100% to the original payment method.'
        ]
      },
      {
        heading: '9. Fair Usage Policy',
        paragraphs: [
          'To ensure fair pricing and genuine service for all shoppers, accounts or phone numbers demonstrating patterns of excessive returns, repeated COD refusals, or fraudulent claims may have return/COD privileges restricted or revoked at Ajora Collection’s discretion.'
        ]
      }
    ]
  },
  terms: {
    title: 'Terms & Conditions',
    updated: 'Last Updated: December 2026',
    intro: 'Welcome to Ajora Collection. These Terms & Conditions ("Terms") constitute a legally binding agreement between you ("Customer", "User", or "you") and Ajora Collection ("we", "us", or "our"), governing your access to and use of our website, products, and services. By browsing our storefront, creating an account, or placing an order, you confirm that you have read, understood, and agreed to be bound by these Terms and all referenced policies.',
    sections: [
      {
        heading: '1. Eligibility & Account Responsibility',
        paragraphs: [
          'By using this website, you represent that you are at least 18 years of age and legally capable of entering into binding contracts under the Indian Contract Act, 1872. Minors under 18 may browse or purchase only under the supervision of a parent or legal guardian.',
          'If you create a customer account, you are solely responsible for maintaining the confidentiality of your password and one-time verification codes (OTPs), and for all activities occurring under your account. You agree to provide truthful, current, and complete contact and delivery details and to notify us immediately of any unauthorised account access.'
        ]
      },
      {
        heading: '2. Product Nature, Artificial Jewellery Disclaimer & Appearance',
        paragraphs: [
          'All products offered on Ajora Collection are fashion / artificial (imitation) jewellery crafted from base alloys, brass, copper, pearls, kundan, semi-precious stones, and gold/silver/rhodium plating—not solid precious gold, silver, or certified diamonds unless expressly stated otherwise.',
          'We make every effort to photograph and describe products accurately. However, because screens, lighting, and handcrafted finishes vary, slight variations in colour tone, stone alignment, or polish sheen may occur and do not constitute defects. Care instructions (avoiding direct perfume, water, sweat, and harsh chemicals) must be followed to preserve plating longevity.'
        ]
      },
      {
        heading: '3. Pricing, Taxes & Order Acceptance',
        paragraphs: [
          'All prices are displayed in Indian Rupees (₹ / INR) and are inclusive of applicable Indian Goods and Services Tax (GST) unless stated otherwise. Shipping fees (₹79 on orders under ₹999; free at or above ₹999) are displayed transparently before checkout confirmation.',
          'Displaying a product on our website constitutes an invitation to offer. Your order represents an offer to purchase, which is accepted only when we verify inventory and confirm your order. All authoritative product prices and totals are calculated strictly server-side from our live catalogue; orders submitted with altered or outdated client-side pricing or unavailable items are automatically declined.'
        ]
      },
      {
        heading: '4. Payments, Razorpay Processing & Cash on Delivery',
        paragraphs: [
          'Ajora Collection accepts prepaid online payments (UPI, Credit Cards, Debit Cards, NetBanking) processed securely through Razorpay Software Private Limited, as well as Cash on Delivery (COD) on eligible orders within India.',
          'By choosing an online payment method, you authorise Razorpay and your issuing bank to debit the verified order total. Ajora Collection does not capture, process, or store your full card number, CVV, or UPI PIN. In rare cases where a payment is debited from your bank but an order confirmation does not immediately appear due to network interruption, our automated webhook reconciliation and support team will either confirm the order or refund the amount within 5–7 business days.'
        ]
      },
      {
        heading: '5. Inventory Availability & Pricing Errors',
        paragraphs: [
          'While stock levels are updated atomically in real time at checkout, simultaneous high-demand purchases may occasionally exhaust inventory. In the event of an inadvertent typographical error, system glitch, or incorrect price listing, Ajora Collection reserves the right to cancel any affected order prior to shipment and issue a full refund of any amount paid.'
        ]
      },
      {
        heading: '6. Intellectual Property Rights',
        paragraphs: [
          'All content published on this website—including the Ajora Collection name, diamond monogram logo, product photography, 3D models, copywriting, graphics, UI layouts, and source code—is the exclusive intellectual property of Ajora Collection or its licensors and is protected under Indian copyright, trademark, and design laws.',
          'You may not copy, scrape, reproduce, mirror, resell, republish, or commercially exploit any portion of the website or its imagery without our prior written consent.'
        ]
      },
      {
        heading: '7. Prohibited Conduct & Website Security',
        paragraphs: [
          'When accessing our website and APIs, you strictly agree NOT to:'
        ],
        bullets: [
          'Attempt to manipulate prices, bypass payment verification, exploit automated scripts, or place fraudulent/fake COD orders.',
          'Probe, scan, brute-force, inject code/queries, or test the vulnerability of our servers, authentication endpoints, or databases.',
          'Impersonate another person, submit false shipping information, or harass customer support staff.',
          'Use automated bots or scrapers to harvest customer data, order IDs, or catalogue assets.'
        ]
      },
      {
        heading: '8. Skin Sensitivity & Allergy Disclaimer',
        paragraphs: [
          'While our pieces are crafted with skin-friendly plating, individuals with known metal sensitivities or allergies to nickel, brass, or alloy coatings should exercise caution. Ajora Collection is not liable for individual dermatological reactions resulting from personal metal allergies.'
        ]
      },
      {
        heading: '9. Limitation of Liability & Indemnity',
        paragraphs: [
          'To the maximum extent permitted by applicable Indian law, Ajora Collection’s total aggregate liability for any claim arising out of or relating to an order or use of this website shall not exceed the actual purchase price paid by you for the specific product giving rise to the claim.',
          'In no event shall Ajora Collection be liable for indirect, incidental, consequential, or punitive damages, including lost profits, event delays, or third-party carrier/payment-gateway outages. You agree to indemnify and hold Ajora Collection harmless against claims arising from your breach of these Terms or misuse of the website.'
        ]
      },
      {
        heading: '10. Governing Law, Jurisdiction & Grievance Redressal',
        paragraphs: [
          'These Terms are governed by and construed in accordance with the laws of India, including the Consumer Protection Act, 2019 and the Information Technology Act, 2000. Any disputes arising under these Terms shall be subject to the exclusive jurisdiction of the competent courts in Ludhiana, Punjab, India.',
          'In accordance with the Consumer Protection (E-Commerce) Rules, 2020, any grievance or complaint may be addressed to our Grievance Officer at hello@ajoracollection.in (Model Town, Ludhiana, Punjab 141002). We acknowledge grievances within 48 hours and aim to resolve them within 30 days.'
        ]
      },
      {
        heading: '11. Amendments & Severability',
        paragraphs: [
          'Ajora Collection may update these Terms periodically to reflect operational, legal, or regulatory changes. The "Last Updated" date at the top indicates the latest revision. Continued use of the website after updates constitutes acceptance of the revised Terms. If any provision is held unenforceable, the remaining provisions shall continue in full force and effect.'
        ]
      }
    ]
  },
  privacy: {
    title: 'Privacy Policy',
    updated: 'Last Updated: December 2026',
    intro: 'Ajora Collection ("we", "us", "our") respects your privacy and is committed to protecting the personal data you entrust to us. This Privacy Policy describes how we collect, use, store, share, and safeguard your information when you browse our website, place an order, or create an account, in alignment with India’s Digital Personal Data Protection Act, 2023 (DPDP Act) and the Information Technology (Reasonable Security Practices and Procedures) Rules.',
    sections: [
      {
        heading: '1. Personal Data We Collect',
        paragraphs: [
          'We collect only the minimum personal information strictly necessary to fulfil your orders, communicate with you, and secure our platform:'
        ],
        bullets: [
          'Identity & Contact Information: Full name, 10-digit mobile number, and email address.',
          'Delivery Information: Street address, landmark, city, state, and 6-digit PIN code.',
          'Order & Transaction Metadata: Purchased items, quantities, order totals, payment method (COD / UPI / Card), payment status, and Razorpay transaction references (order_id / payment_id).',
          'Account & Communication Data: Hashed account password (if you create a customer account), saved shipping addresses, newsletter opt-in preference, and messages submitted via our Contact Us form.',
          'Technical & Security Logs: IP address (used solely for rate-limiting, fraud prevention, and abuse mitigation) and basic browser session storage for your shopping cart.'
        ]
      },
      {
        heading: '2. Payment Information Security (Zero Card Storage)',
        paragraphs: [
          'All online payments are processed inside PCI-DSS compliant checkout flows operated by Razorpay. Ajora Collection NEVER collects, accesses, or stores your credit/debit card number, CVV, expiry date, net-banking credentials, or UPI PIN on our servers.'
        ]
      },
      {
        heading: '3. How We Use Your Information',
        paragraphs: [
          'We process your personal data strictly for lawful, transparent purposes:'
        ],
        bullets: [
          'Processing, verifying, packing, shipping, and delivering your jewellery orders.',
          'Sending transactional order confirmations, shipping status notifications, and 6-digit account verification codes via Email or WhatsApp.',
          'Providing public Order Tracking (with your phone number, email, and street address masked for privacy).',
          'Handling returns, exchanges, refunds, customer support inquiries, and warranty/damage claims.',
          'Preventing brute-force attacks, checkout spam, payment tampering, and fraudulent COD orders.',
          'Sending occasional product launch newsletters ONLY if you have explicitly subscribed (you may unsubscribe at any time).'
        ]
      },
      {
        heading: '4. Data Sharing & Third-Party Service Providers',
        paragraphs: [
          'Ajora Collection NEVER sells, rents, or trades your personal data to advertisers or data brokers. We share strictly necessary data only with vetted infrastructure partners required to operate our store:'
        ],
        bullets: [
          'Payment Processing: Razorpay (for verifying online UPI/card payments and processing refunds).',
          'Cloud Infrastructure & Database: MongoDB Atlas (encrypted-at-rest database hosting) and Vercel / cloud hosting providers.',
          'Notifications & Messaging: Meta WhatsApp Business Cloud API and SMTP email providers (for order confirmations and OTP delivery).',
          'Logistics & Courier Partners: Name, delivery address, and phone number strictly to deliver your parcel.',
          'Legal Compliance: Government or law-enforcement authorities only when legally mandated by a valid court order or statutory requirement.'
        ]
      },
      {
        heading: '5. Cookies & Browser Local Storage',
        paragraphs: [
          'We use minimal browser storage to make shopping smooth and fast—specifically storing your shopping bag items (`ajora_cart`) in localStorage so your cart survives page refreshes, and storing a short-lived session token in sessionStorage when you sign in to your customer account. We do not deploy invasive cross-site third-party ad tracking cookies.'
        ]
      },
      {
        heading: '6. Data Security Measures',
        paragraphs: [
          'We implement industry-standard technical and organisational safeguards to protect your data, including HTTPS/TLS encryption in transit, bcrypt password hashing, cryptographically random one-time verification codes with expiration and lockout limits, HMAC-SHA256 payment signature verification, strict API rate limiting, input sanitisation, and role-based administrative access controls.'
        ]
      },
      {
        heading: '7. Data Retention',
        paragraphs: [
          'We retain order and invoicing records for the period required under Indian tax, GST, and accounting regulations (typically up to 8 years for financial records). Customer account profiles, saved addresses, and newsletter subscriptions are retained until you delete your account or withdraw consent. Temporary checkout snapshots automatically expire and purge within 24 hours.'
        ]
      },
      {
        heading: '8. Your Privacy Rights (Access, Correction & Deletion)',
        paragraphs: [
          'Under the DPDP Act, 2023 and our privacy commitments, you have the right to:'
        ],
        bullets: [
          'Access & Correct: View and edit your saved personal details, email, phone number, and addresses anytime under My Account.',
          'Permanent Account Deletion: Permanently delete your customer account and saved profile directly via My Account → Account Settings → Delete Account, or by emailing hello@ajoracollection.in.',
          'Withdraw Marketing Consent: Opt out of newsletters at any time via Account Settings or by writing to us.',
          'Grievance Redressal: Escalate any privacy concern directly to our Data Protection & Grievance Officer.'
        ]
      },
      {
        heading: '9. Children’s Privacy',
        paragraphs: [
          'Our website is not directed to children under 18 years of age, and we do not knowingly collect personal data from minors without verifiable parental consent. If you believe a minor has submitted personal data to us, please contact hello@ajoracollection.in for prompt deletion.'
        ]
      },
      {
        heading: '10. Contact & Data Protection Officer',
        paragraphs: [
          'For any questions about this Privacy Policy, data access requests, or deletion requests, please contact our Grievance & Data Protection Desk at hello@ajoracollection.in or write to Ajora Collection, Model Town, Ludhiana, Punjab 141002, India. We respond to all verified privacy requests within 7 business days.'
        ]
      }
    ]
  }
};
const STEPS = ['Order Placed','Confirmed','Packed','Shipped','Out for Delivery','Delivered'];
const ORDERS = {
  'AJR-10293': { items:[{name:'Rani Kada, Set of 2', qty:1, price:1899},{name:'The Zara Solitaire Ring', qty:1, price:999}], total:2898, placedOn:'24 Aug 2026', status:4, mine:false }
};
window.STEPS = STEPS;
window.ORDERS = ORDERS;
const FREE_SHIP = 999;

/* ============================================================
   STATE
   ============================================================ */
const CART_STORAGE_KEY = 'ajora_cart';
function loadCart(){
  try {
    const raw = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || '{}');
    if(!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const clean = {};
    Object.entries(raw).forEach(([k, v]) => {
      const qty = Math.floor(Number(v));
      if(k && Number.isFinite(qty) && qty > 0) clean[k] = qty;
    });
    return clean;
  } catch(e){
    return {};
  }
}
function saveCart(){
  try { localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart)); } catch(e){}
}
let cart = loadCart();
let isLoggedIn = false;
let currentUserName = '';
let currentFilter = 'all';
let searchQuery = '';
let jewelUid = 0;
let lastSyncedHash = null;

/* ============================================================
   JEWEL SVG GENERATOR
   ============================================================ */
function jewel(type, accent){
  const id = 'jg' + (jewelUid++);
  accent = accent || '#6E2A2A';
  const gold = `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#E9D2A0"/><stop offset="55%" stop-color="#B8935A"/><stop offset="100%" stop-color="#7C5B31"/></linearGradient>`;
  let inner = '';
  if(type === 'necklace'){
    inner = `<path d="M40 58 Q120 128 200 58" fill="none" stroke="url(#${id})" stroke-width="3" stroke-linecap="round" stroke-dasharray="0.5 8"/>
      <polygon points="120,116 146,152 120,188 94,152" fill="url(#${id})" stroke="${accent}" stroke-width="1.5"/>
      <polygon points="120,116 146,152 120,152" fill="rgba(255,255,255,.4)"/>
      <polygon points="72,70 84,84 72,98 60,84" fill="url(#${id})"/>
      <polygon points="168,70 180,84 168,98 156,84" fill="url(#${id})"/>`;
  } else if(type === 'earrings'){
    inner = `<g transform="translate(72,46)">
        <circle r="7" fill="url(#${id})"/>
        <path d="M0 7 Q -5 30 0 42" stroke="url(#${id})" stroke-width="2.5" fill="none"/>
        <polygon points="0,42 16,60 0,78 -16,60" fill="url(#${id})" stroke="${accent}" stroke-width="1.2"/>
        <circle cy="92" r="4" fill="url(#${id})"/>
      </g>
      <g transform="translate(168,46)">
        <circle r="7" fill="url(#${id})"/>
        <path d="M0 7 Q 5 30 0 42" stroke="url(#${id})" stroke-width="2.5" fill="none"/>
        <polygon points="0,42 16,60 0,78 -16,60" fill="url(#${id})" stroke="${accent}" stroke-width="1.2"/>
        <circle cy="92" r="4" fill="url(#${id})"/>
      </g>`;
  } else if(type === 'bangle'){
    inner = `<circle cx="120" cy="120" r="68" fill="none" stroke="url(#${id})" stroke-width="10"/>
      <circle cx="188" cy="120" r="5" fill="${accent}"/>
      <circle cx="163.1" cy="168.1" r="5" fill="${accent}"/>
      <circle cx="120" cy="188" r="5" fill="${accent}"/>
      <circle cx="76.9" cy="168.1" r="5" fill="${accent}"/>
      <circle cx="52" cy="120" r="5" fill="${accent}"/>
      <circle cx="76.9" cy="71.9" r="5" fill="${accent}"/>
      <circle cx="120" cy="52" r="5" fill="${accent}"/>
      <circle cx="163.1" cy="71.9" r="5" fill="${accent}"/>`;
  } else if(type === 'ring'){
    inner = `<path d="M82 158 A38 38 0 1 0 158 158" fill="none" stroke="url(#${id})" stroke-width="9"/>
      <polygon points="120,58 150,92 120,126 90,92" fill="url(#${id})" stroke="${accent}" stroke-width="1.5"/>
      <polygon points="120,58 150,92 120,92" fill="rgba(255,255,255,.4)"/>`;
  } else if(type === 'bracelet'){
    inner = `<path d="M40 130 Q120 100 200 130" fill="none" stroke="url(#${id})" stroke-width="4" stroke-linecap="round"/>
      <circle cx="58" cy="125" r="6" fill="url(#${id})"/>
      <circle cx="89" cy="112" r="6" fill="url(#${id})"/>
      <circle cx="120" cy="108" r="6" fill="url(#${id})"/>
      <circle cx="151" cy="112" r="6" fill="url(#${id})"/>
      <circle cx="182" cy="125" r="6" fill="url(#${id})"/>`;
  }
  return `<svg viewBox="0 0 240 240" class="jewel-svg" aria-hidden="true"><defs>${gold}</defs>${inner}</svg>`;
}
window.jewel = jewel; // exposed so the 3D module script can fall back to flat art if WebGL init ever fails

/* ============================================================
   HELPERS
   ============================================================ */
function money(n){ return '₹' + n.toLocaleString('en-IN'); }
function capitalize(s){ return s.charAt(0).toUpperCase() + s.slice(1); }
function formatDate(d){ return d.toLocaleDateString('en-IN', {day:'numeric', month:'short', year:'numeric'}); }
function escHtml(v){
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
window.escHtml = escHtml;
let toastTimer;
function toast(msg){
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>el.classList.remove('show'), 2800);
}

/* ============================================================
   NAVIGATION / ROUTER
   ============================================================ */
function parseRouteHash(hashStr){
  const raw = String(hashStr || '').replace(/^#\/?/, '').trim();
  if(!raw) return { pageId: 'home', param: undefined };
  const slashIdx = raw.indexOf('/');
  const pageId = (slashIdx >= 0 ? raw.slice(0, slashIdx) : raw).toLowerCase();
  let param;
  if(slashIdx >= 0){
    try { param = decodeURIComponent(raw.slice(slashIdx + 1)); }
    catch(e){ param = raw.slice(slashIdx + 1); }
  }
  if(!document.querySelector(`.page[data-page="${pageId}"]`)){
    return { pageId: 'home', param: undefined };
  }
  if(pageId === 'confirmation'){
    const confirmEl = document.getElementById('confirmContent');
    if(!confirmEl || !confirmEl.innerHTML.trim()){
      return { pageId: 'home', param: undefined };
    }
  }
  return { pageId, param };
}

function navigate(pageId, param){
  if(pageId === 'account' && !isLoggedIn){
    pageId = 'login';
    param = undefined;
    document.getElementById('authNotice').style.display = 'block';
  }
  const target = document.querySelector(`.page[data-page="${pageId}"]`);
  if(!target) return;
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  target.classList.add('active');
  window.scrollTo({top:0, left:0, behavior:'auto'});
  closeDrawer(); closeSearch(); closeMobileNav();

  if(pageId === 'shop'){
    if(param){ currentFilter = param; }
    else if(!searchQuery){ currentFilter = 'all'; }
    renderShop();
  }
  if(pageId === 'collections'){ renderCollections(); }
  if(pageId === 'policy'){ renderPolicy(param || 'shipping'); }
  if(pageId === 'track'){ if(param){ document.getElementById('trackInput').value = param; doTrack(); } else { document.getElementById('trackResult').innerHTML=''; document.getElementById('trackInput').value=''; } }
  if(pageId === 'account'){ renderAccount(); }
  if(pageId === 'cart'){ renderCartPage(); }

  document.querySelectorAll('.main-nav a').forEach(a=>{
    a.classList.toggle('active', a.dataset.page === pageId);
  });

  const nextHash = (pageId === 'home' && !param)
    ? (window.location.hash && window.location.hash !== '#' ? '#home' : window.location.hash)
    : ('#' + pageId + (param ? '/' + encodeURIComponent(param) : ''));
  if(window.location.hash !== nextHash){
    lastSyncedHash = nextHash;
    window.location.hash = nextHash;
  }
}
window.navigate = navigate;

window.addEventListener('hashchange', () => {
  if(window.location.hash === lastSyncedHash){
    lastSyncedHash = null;
    return;
  }
  lastSyncedHash = null;
  const route = parseRouteHash(window.location.hash);
  window.navigate(route.pageId, route.param);
});

/* ============================================================
   MOBILE NAV / SEARCH / DRAWER TOGGLES
   ============================================================ */
function toggleMobileNav(){
  const adminPage = document.querySelector('.page[data-page="admin"].active');
  const adminLayout = document.getElementById('adminLayout');
  if(adminPage && adminLayout && adminLayout.style.display !== 'none' && typeof toggleAdminSidebar === 'function'){
    toggleAdminSidebar();
    return;
  }
  const nav = document.getElementById('mainNav');
  if(!nav) return;
  const open = nav.classList.toggle('open');
  const bd = document.getElementById('mobileNavBackdrop');
  const hdr = document.querySelector('.site-header');
  if(bd) bd.classList.toggle('open', open);
  if(hdr) hdr.classList.toggle('nav-open', open);
  if(document.body && document.body.style) document.body.style.overflow = open ? 'hidden' : '';
}
function closeMobileNav(){
  const nav = document.getElementById('mainNav');
  if(nav) nav.classList.remove('open');
  const bd = document.getElementById('mobileNavBackdrop');
  const hdr = document.querySelector('.site-header');
  if(bd) bd.classList.remove('open');
  if(hdr) hdr.classList.remove('nav-open');
  if(typeof closeAdminSidebarMobile === 'function') closeAdminSidebarMobile();
  if(document.body && document.body.style) document.body.style.overflow = '';
}
function toggleSearch(){
  const el = document.getElementById('searchOverlay');
  el.classList.toggle('open');
  if(el.classList.contains('open')){ setTimeout(()=>document.getElementById('searchInput').focus(), 100); }
}
function closeSearch(){ document.getElementById('searchOverlay').classList.remove('open'); }
function doSearch(){
  searchQuery = document.getElementById('searchInput').value.trim();
  currentFilter = 'all';
  navigate('shop');
  closeSearch();
}
function toggleDrawer(){
  const open = document.getElementById('cartDrawer').classList.toggle('open');
  document.getElementById('drawerBackdrop').classList.toggle('open', open);
}
function closeDrawer(){
  document.getElementById('cartDrawer').classList.remove('open');
  document.getElementById('drawerBackdrop').classList.remove('open');
}
function goAccount(){
  if(isLoggedIn){ navigate('account'); } else { navigate('login'); }
}

/* ============================================================
   CART LOGIC
   ============================================================ */
function isOutOfStock(p){
  return !p || p.status === 'out_of_stock' || (p.stock !== undefined && Number(p.stock) <= 0);
}
function addToCart(id){
  const p = PRODUCTS.find(x => x.id === id);
  if(p && isOutOfStock(p)){
    toast('This piece is currently out of stock.');
    return;
  }
  if(p && typeof p.stock === 'number' && (cart[id] || 0) >= p.stock){
    toast(`Only ${p.stock} available in stock.`);
    return;
  }
  cart[id] = (cart[id] || 0) + 1;
  saveCart();
  updateCartUI();
  const btn = document.querySelector(`.btn-add[data-id="${id}"]`);
  if(btn && !btn.disabled){ btn.textContent = 'Added ✓'; btn.classList.add('added'); setTimeout(()=>{ if(!btn.disabled){ btn.textContent='Add to Cart'; btn.classList.remove('added'); } }, 1400); }
  document.getElementById('cartDrawer').classList.add('open');
  document.getElementById('drawerBackdrop').classList.add('open');
}
function changeQty(id, delta){
  if(delta > 0){
    const p = PRODUCTS.find(x => x.id === id);
    if(p && isOutOfStock(p)){
      toast('This piece is currently out of stock.');
      return;
    }
    if(p && typeof p.stock === 'number' && (cart[id] || 0) + delta > p.stock){
      toast(`Only ${p.stock} available in stock.`);
      return;
    }
  }
  cart[id] = (cart[id] || 0) + delta;
  if(cart[id] <= 0) delete cart[id];
  saveCart();
  updateCartUI();
}
function unitPrice(p){
  return p && p.discountPrice > 0 && p.discountPrice < p.price ? p.discountPrice : (p ? p.price : 0);
}
function cartCount(){ return Object.values(cart).reduce((a,b)=>a+b, 0); }
function cartSubtotal(){
  return Object.entries(cart).reduce((sum,[id,qty])=>{
    const p = PRODUCTS.find(x=>x.id===id);
    return sum + (p ? unitPrice(p)*qty : 0);
  }, 0);
}
function cartRow(id, big){
  const p = PRODUCTS.find(x=>x.id===id);
  const qty = cart[id];
  if(!p) return '';
  const price = unitPrice(p);
  const safeId = escHtml(p.id);
  const visual = p.image ? `<img src="${escHtml(p.image)}" alt="${escHtml(p.name)}" class="cart-thumb-img">` : jewel(p.jewel);
  return `<div class="cart-row ${big?'cart-row--big':''}">
    <div class="cart-row-visual">${visual}</div>
    <div class="cart-row-info">
      <h4>${escHtml(p.name)}</h4>
      <p class="cart-row-cat">${escHtml(capitalize(p.cat))}</p>
      <div class="qty-stepper">
        <button onclick="changeQty('${safeId}',-1)" aria-label="Decrease quantity">−</button>
        <span>${qty}</span>
        <button onclick="changeQty('${safeId}',1)" aria-label="Increase quantity">+</button>
      </div>
    </div>
    <div class="cart-row-price">
      <span>${money(price*qty)}</span>
      <button class="cart-row-remove" onclick="changeQty('${safeId}',${-qty})">Remove</button>
    </div>
  </div>`;
}
function updateCartUI(){
  const count = cartCount();
  const badge = document.getElementById('cartBadge');
  badge.textContent = count;
  badge.style.display = count > 0 ? 'flex' : 'none';

  const ids = Object.keys(cart);
  const sub = cartSubtotal();

  const shipEl = document.getElementById('drawerShip');
  const remain = Math.max(0, FREE_SHIP - sub);
  shipEl.innerHTML = remain > 0
    ? `Add ${money(remain)} more for free shipping<div class="drawer-ship-bar"><span style="width:${Math.min(100,(sub/FREE_SHIP)*100)}%"></span></div>`
    : `✓ You've unlocked free shipping<div class="drawer-ship-bar"><span style="width:100%"></span></div>`;

  const bodyEl = document.getElementById('drawerBody');
  bodyEl.innerHTML = ids.length
    ? ids.map(id=>cartRow(id,false)).join('')
    : `<div class="empty-state"><p>Your bag is empty.</p><button class="btn btn--outline" onclick="navigate('shop')">Start Shopping</button></div>`;

  const footEl = document.getElementById('drawerFoot');
  footEl.innerHTML = ids.length
    ? `<div class="drawer-subtotal"><span>Subtotal</span><span>${money(sub)}</span></div>
       <button class="btn btn--dark btn--full" onclick="navigate('cart')">View Bag &amp; Checkout</button>`
    : '';

  if(document.querySelector('.page[data-page="cart"]').classList.contains('active')){
    renderCartPage();
  }
}
function renderCartPage(){
  const ids = Object.keys(cart);
  const itemsEl = document.getElementById('cartPageItems');
  itemsEl.innerHTML = ids.length
    ? ids.map(id=>cartRow(id,true)).join('')
    : `<div class="empty-state"><p>Your bag is empty — let's fix that.</p><button class="btn btn--dark" onclick="navigate('shop')">Browse Jewellery</button></div>`;

  const sub = cartSubtotal();
  const ship = sub === 0 ? 0 : (sub >= FREE_SHIP ? 0 : 79);
  const total = sub + ship;
  document.getElementById('checkoutSummary').innerHTML = `
    <div class="checkout-line"><span>Subtotal</span><span>${money(sub)}</span></div>
    <div class="checkout-line"><span>Shipping</span><span>${ship===0 ? 'Free' : money(ship)}</span></div>
    <div class="checkout-line total"><span>Total</span><span>${money(total)}</span></div>`;

  document.getElementById('placeOrderBtn').disabled = ids.length === 0;
}

/* ============================================================
   CHECKOUT / ORDERS & BACKEND API INTEGRATION
   ============================================================ */
const API_BASE_URL = window.API_BASE_URL || 'http://localhost:5000/api';

async function placeOrder(e){
  e.preventDefault();
  if(cartCount() === 0) return;
  const form = document.getElementById('checkoutForm');
  const placeBtn = document.getElementById('placeOrderBtn');

  let nameVal = '', phoneVal='', emailVal='', addrVal='', pinVal='', payVal='Cash on Delivery';
  try {
    const inputs = form.querySelectorAll('input, textarea');
    inputs.forEach(inp => {
      if(inp.type === 'radio'){
        if(inp.checked){
          payVal = inp.value || (inp.closest('label') ? inp.closest('label').textContent.trim() : 'Cash on Delivery');
        }
        return;
      }
      const lab = inp.closest('.form-field');
      const labTxt = lab ? lab.querySelector('label') : null;
      const key = ((labTxt ? labTxt.textContent.trim().toLowerCase() : '') + ' ' + (inp.placeholder || '') + ' ' + (inp.id || '')).toLowerCase();
      if(key.includes('name')) nameVal = inp.value.trim();
      else if(key.includes('phone') || key.includes('mobile')) phoneVal = inp.value.trim();
      else if(key.includes('email')) emailVal = inp.value.trim();
      else if(key.includes('address') || key.includes('delivery')) addrVal = inp.value.trim();
      else if(key.includes('pin')) pinVal = inp.value.trim();
    });
  } catch(err){}

  const items = Object.entries(cart).map(([id,qty])=>{
    const p = PRODUCTS.find(x=>x.id===id) || { name: 'Item', price: 0 };
    return { name: p.name, qty, price: unitPrice(p), productId: p.id };
  });
  const sub = cartSubtotal();
  const ship = sub >= FREE_SHIP ? 0 : 79;
  const total = sub + ship;
  const isOnlinePayment = payVal !== 'Cash on Delivery';

  const resetBtn = () => {
    if (placeBtn) {
      placeBtn.disabled = false;
      placeBtn.textContent = 'Place Order';
    }
  };

  const finalizeOrder = async (rzpPayment) => {
    const orderPayload = {
      customerName: nameVal || (currentUserName || 'Guest Customer'),
      customerPhone: phoneVal || '9999999999',
      customerEmail: emailVal || '',
      deliveryAddress: {
        fullAddress: addrVal ? `${addrVal}, Pincode: ${pinVal || 'N/A'}` : 'N/A',
        street: addrVal,
        pincode: pinVal
      },
      products: items,
      subtotal: sub,
      shippingFee: ship,
      totalAmount: total,
      paymentMethod: payVal,
      ...(rzpPayment ? {
        razorpayOrderId: rzpPayment.razorpay_order_id,
        razorpayPaymentId: rzpPayment.razorpay_payment_id,
        razorpaySignature: rzpPayment.razorpay_signature
      } : {})
    };

    let orderId = 'AJR-' + Math.floor(10000 + Math.random()*89999);
    if (placeBtn) {
      placeBtn.disabled = true;
      placeBtn.textContent = rzpPayment ? 'Verifying Payment...' : 'Placing Order & Notifying...';
    }

    try {
      const res = await fetch(`${API_BASE_URL}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast(data.message || 'Could not place order. Please try again.');
        resetBtn();
        return;
      }
      if (data.order && data.order.orderId) {
        orderId = data.order.orderId;
      }
    } catch (apiErr) {
      if (isOnlinePayment) {
        toast('Network error while verifying payment. Please contact support with Payment ID: ' + (rzpPayment?.razorpay_payment_id || ''));
        resetBtn();
        return;
      }
      console.warn('Backend server offline or unreachable, COD order stored locally:', apiErr);
    } finally {
      resetBtn();
    }

    ORDERS[orderId] = {
      items,
      total,
      placedOn: formatDate(new Date()),
      status: 0,
      mine: true,
      paymentStatus: rzpPayment ? 'Paid' : 'Pending',
      razorpayPaymentId: rzpPayment ? rzpPayment.razorpay_payment_id : null,
      customer: {
        name: nameVal || (currentUserName || 'Guest Customer'),
        phone: phoneVal || '—',
        email: emailVal || '—',
        address: addrVal || '—',
        pincode: pinVal || '—',
        payMethod: payVal
      }
    };

    items.forEach(it => {
      try { if(typeof adjustStock === 'function') adjustStock(it.productId, -it.qty); } catch(err){}
    });
    cart = {};
    saveCart();
    updateCartUI();
    try { syncWindowGlobals && syncWindowGlobals(); } catch(err){}
    renderConfirmation(orderId, ORDERS[orderId]);
    navigate('confirmation');
  };

  if (!isOnlinePayment) {
    await finalizeOrder(null);
    return;
  }

  if (typeof window.Razorpay !== 'function') {
    toast('Razorpay Checkout could not load. Check your connection or select Cash on Delivery.');
    return;
  }

  if (placeBtn) {
    placeBtn.disabled = true;
    placeBtn.textContent = 'Opening Razorpay...';
  }

  try {
    const rzpRes = await fetch(`${API_BASE_URL}/orders/razorpay-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        products: items,
        customerName: nameVal || (currentUserName || 'Guest Customer'),
        customerPhone: phoneVal || currentUserMobile || '',
        customerEmail: emailVal || currentUserEmail || '',
        deliveryAddress: {
          fullAddress: addrVal ? `${addrVal}, Pincode: ${pinVal || 'N/A'}` : '',
          street: addrVal,
          pincode: pinVal
        },
        paymentMethod: payVal
      })
    });
    const rzpData = await rzpRes.json().catch(() => ({}));
    if (!rzpRes.ok || !rzpData.razorpayOrderId) {
      toast(rzpData.message || 'Unable to start online payment. Try Cash on Delivery.');
      resetBtn();
      return;
    }

    const rzp = new window.Razorpay({
      key: rzpData.keyId,
      amount: rzpData.amount,
      currency: rzpData.currency || 'INR',
      name: 'Ajora Collection',
      description: `${items.length} item${items.length > 1 ? 's' : ''} · Jewellery Order`,
      order_id: rzpData.razorpayOrderId,
      prefill: {
        name: nameVal || currentUserName || '',
        email: emailVal || currentUserEmail || '',
        contact: phoneVal || currentUserMobile || ''
      },
      theme: { color: '#B8935A' },
      modal: {
        ondismiss: function () {
          resetBtn();
          toast('Payment cancelled — your order was not placed.');
        }
      },
      handler: async function (response) {
        await finalizeOrder(response);
      }
    });

    rzp.on('payment.failed', function (resp) {
      resetBtn();
      toast((resp && resp.error && resp.error.description) || 'Payment failed. Please try again.');
    });

    rzp.open();
  } catch (err) {
    resetBtn();
    toast('Cannot reach payment server. Ensure backend is running or choose Cash on Delivery.');
  }
}

function renderConfirmation(orderId, order){
  const safeOrderId = escHtml(orderId);
  const paidNote = order.paymentStatus === 'Paid'
    ? `<p style="color:var(--emerald);font-weight:600;font-size:.9rem;margin-bottom:.6rem;">✓ Paid via ${escHtml(order.customer?.payMethod || 'Razorpay')}${order.razorpayPaymentId ? ` · Ref: <span class="mono">${escHtml(order.razorpayPaymentId)}</span>` : ''}</p>`
    : '';
  document.getElementById('confirmContent').innerHTML = `
    <div class="confirm-check">✓</div>
    <span class="eyebrow" style="text-align:center;">Order Confirmed</span>
    <h2>Thank you — it's on its way to being made beautiful.</h2>
    <p class="confirm-id">Order ID: <strong>${safeOrderId}</strong></p>
    ${paidNote}
    <p class="confirm-total">Total: ${money(order.total)} · Placed ${escHtml(order.placedOn)}</p>
    <div class="confirm-actions">
      <button class="btn btn--dark" onclick="navigate('track',decodeURIComponent('${encodeURIComponent(orderId)}'))">Track This Order</button>
      <button class="btn btn--outline" onclick="navigate('shop')">Continue Shopping</button>
    </div>`;
}

/* ============================================================
   TRACK ORDER
   ============================================================ */
async function doTrack(){
  const idRaw = document.getElementById('trackInput').value.trim().toUpperCase();
  const result = document.getElementById('trackResult');
  if(!idRaw){ result.innerHTML = `<p class="track-empty">Enter an order ID to see its status.</p>`; return; }

  let order = ORDERS[idRaw];
  if(!order){
    result.innerHTML = `<p class="track-empty">Searching order #${escHtml(idRaw)}...</p>`;
    try {
      const res = await fetch(`${API_BASE_URL}/orders/${encodeURIComponent(idRaw)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.order) {
          const bo = data.order;
          const statusMap = {
            'Order Placed': 0,
            'Confirmed': 1,
            'Packed': 2,
            'Shipped': 3,
            'Out for Delivery': 4,
            'Delivered': 5,
            'Cancelled': -1,
            'New Order': 0,
            'Processing': 1
          };
          order = {
            items: bo.products || [],
            total: bo.totalAmount,
            placedOn: formatDate(new Date(bo.createdAt || Date.now())),
            status: statusMap[bo.status] !== undefined ? statusMap[bo.status] : 0,
            customer: {
              name: bo.customerName,
              phone: bo.customerPhone || '',
              address: bo.deliveryAddress?.fullAddress || '',
              payMethod: bo.paymentMethod
            }
          };
          ORDERS[idRaw] = order;
        }
      }
    } catch(e){}
  }

  if(!order){
    result.innerHTML = `<div class="track-empty">
      <p>We couldn't find an order with ID <strong>${escHtml(idRaw)}</strong>.</p>
      <p class="track-hint">Try <button class="linklike" onclick="document.getElementById('trackInput').value='AJR-10293';doTrack();">AJR-10293</button> to see a sample.</p>
    </div>`;
    return;
  }
  const isCancelled = order.status === -1;
  result.innerHTML = `
    <div class="track-card">
      <div class="track-meta"><span>Placed ${escHtml(order.placedOn)}</span><span>${money(order.total)}</span></div>
      ${isCancelled ? `<div class="cancelled-banner">This order has been cancelled.</div>` : ''}
      <div class="stepper">
        ${STEPS.map((s,i)=>`<div class="step ${!isCancelled && i<=order.status?'done':''} ${!isCancelled && i===order.status?'current':''}">
          <span class="step-dot"></span><span class="step-label">${escHtml(s)}</span>
        </div>`).join('')}
      </div>
      <div class="track-items">
        ${order.items.map(it=>`<div class="track-item"><span>${escHtml(it.name)} × ${Number(it.qty)||0}</span><span>${money(it.price*it.qty)}</span></div>`).join('')}
      </div>
    </div>`;
}

/* ============================================================
   AUTH
   ============================================================ */
let currentUserEmail = '';
let currentUserMobile = '';
let otpTimerInterval = null;
let pendingAuthAction = ''; // 'login' or 'signup'
const USER_JWT_KEY = 'ajora_user_jwt';

function getUserStorage(){
  if (typeof sessionStorage !== 'undefined') return sessionStorage;
  if (typeof localStorage !== 'undefined') return localStorage;
  return null;
}
function getUserToken(){
  try { const s = getUserStorage(); return (s && s.getItem(USER_JWT_KEY)) || ''; } catch(_){ return ''; }
}
function setUserToken(tok){
  try { const s = getUserStorage(); if (s) s.setItem(USER_JWT_KEY, tok); } catch(_){}
}
function clearUserToken(){
  try { const s = getUserStorage(); if (s) s.removeItem(USER_JWT_KEY); } catch(_){}
}
function getUserAuthHeaders(){
  const tok = getUserToken();
  return tok ? { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` } : { 'Content-Type': 'application/json' };
}
function applyServerUser(u){
  if(!u) return;
  userProfile.firstName = u.firstName || '';
  userProfile.lastName = u.lastName || '';
  userProfile.email = u.email || '';
  userProfile.mobile = u.mobile || '';
  userProfile.birthDate = u.birthDate || '';
  userProfile.newsletter = u.newsletter !== undefined ? Boolean(u.newsletter) : true;
  userProfile.addresses = Array.isArray(u.addresses) ? u.addresses : [];
  currentUserEmail = userProfile.email;
  currentUserMobile = userProfile.mobile;
  currentUserName = `${userProfile.firstName} ${userProfile.lastName}`.trim() || userProfile.email;
  isLoggedIn = true;
}
async function restoreCustomerSession(){
  const tok = getUserToken();
  if(!tok) return;
  try {
    const res = await fetch(`${API_BASE_URL}/users/auth/me`, {
      headers: getUserAuthHeaders()
    });
    if(!res.ok){ clearUserToken(); return; }
    const data = await res.json().catch(() => ({}));
    if(data && data.user) applyServerUser(data.user);
  } catch(_){}
}
let currentAccountTab = 'details';
let loginMethod = 'email'; // 'email' or 'mobile'

// User profile data (persisted in memory)
let userProfile = {
  firstName: '',
  lastName: '',
  email: '',
  mobile: '',
  birthDate: '',
  addresses: [],
  newsletter: true
};

function switchAuthTab(tab){
  const tabLogin = document.getElementById('tabLogin');
  const tabSignup = document.getElementById('tabSignup');

  if(tabLogin) tabLogin.classList.toggle('active', tab==='login');
  if(tabSignup) tabSignup.classList.toggle('active', tab==='signup');

  const loginForm = document.getElementById('loginForm');
  const signupForm = document.getElementById('signupForm');

  if(loginForm) loginForm.style.display = tab==='login' ? 'block' : 'none';
  if(signupForm) signupForm.style.display = tab==='signup' ? 'block' : 'none';
}

function handleAdminPageLogin(e){
  if(e && e.preventDefault) e.preventDefault();
  navigate('admin');
}

function switchLoginMethod(method){
  loginMethod = method;
  document.getElementById('methodEmail').classList.toggle('active', method==='email');
  document.getElementById('methodMobile').classList.toggle('active', method==='mobile');
  document.getElementById('loginEmailField').style.display = method==='email' ? 'block' : 'none';
  document.getElementById('loginMobileField').style.display = method==='mobile' ? 'block' : 'none';

  // Toggle required attribute so only active field is required
  document.getElementById('loginEmail').required = method==='email';
  document.getElementById('loginMobile').required = method==='mobile';
}

async function handleLogin(e){
  e.preventDefault();
  const password = document.getElementById('loginPassword').value;

  // Check if admin is attempting login through customer form
  const emailInput = document.getElementById('loginEmail');
  const emailVal = emailInput ? emailInput.value.trim().toLowerCase() : '';
  if(emailVal === 'admin' || emailVal === 'admin@ajoracollection.com' || emailVal === 'admin@ajora.com'){
    toast('Redirecting to secure Admin Portal...');
    navigate('admin');
    return;
  }

  if(password.length < 8){
    toast('Password must be at least 8 characters.');
    return;
  }

  let payload;
  let displayTarget;
  if(loginMethod === 'email'){
    const email = document.getElementById('loginEmail').value.trim();
    if(!email){ toast('Please enter your email.'); return; }
    currentUserEmail = email;
    currentUserMobile = '';
    payload = { email, password };
    displayTarget = email;
  } else {
    const mobile = document.getElementById('loginMobile').value.trim();
    if(!mobile){ toast('Please enter your mobile number.'); return; }
    currentUserMobile = mobile;
    currentUserEmail = '';
    payload = { mobile, password };
    displayTarget = mobile;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/users/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if(!res.ok){
      toast(data.message || 'Sign in failed. Please check your credentials.');
      return;
    }
    pendingAuthAction = 'login';
    showOtpModal('email', data.maskedTarget || displayTarget);
  } catch (err) {
    toast('Cannot reach authentication server. Please try again.');
  }
}

async function handleSignup(e){
  e.preventDefault();
  const name = document.getElementById('signupName').value.trim();
  const email = document.getElementById('signupEmail').value.trim();
  const mobile = document.getElementById('signupMobile').value.trim();
  const password = document.getElementById('signupPassword').value;

  if(password.length < 8){
    toast('Password must be at least 8 characters.');
    return;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/users/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, mobile, password })
    });
    const data = await res.json().catch(() => ({}));
    if(!res.ok){
      toast(data.message || 'Could not create account. Please check your details.');
      return;
    }
    const parts = name.split(/\s+/);
    userProfile.firstName = parts[0] || '';
    userProfile.lastName = parts.slice(1).join(' ') || '';
    currentUserName = name;
    currentUserEmail = email;
    currentUserMobile = mobile;
    userProfile.email = email;
    userProfile.mobile = mobile;
    pendingAuthAction = 'signup';
    showOtpModal('email', data.maskedTarget || email);
  } catch (err) {
    toast('Cannot reach authentication server. Please try again.');
  }
}

function showOtpModal(method, contact){
  const overlay = document.getElementById('otpOverlay');

  if(contact && contact.includes('***')){
    document.getElementById('otpSubtext').textContent = `We've sent a 6-digit code to ${contact}.`;
  } else if(method === 'email'){
    const masked = String(contact || '').replace(/(.{2})(.*)(@.*)/, '$1***$3');
    document.getElementById('otpSubtext').textContent = `We've sent a 6-digit code to ${masked}.`;
  } else {
    const c = String(contact || '');
    const masked = c.length > 6 ? c.slice(0, 4) + '****' + c.slice(-2) : c;
    document.getElementById('otpSubtext').textContent = `We've sent a 6-digit code to ${masked}.`;
  }

  document.getElementById('otpError').style.display = 'none';
  overlay.classList.add('open');

  // Clear inputs
  document.querySelectorAll('.otp-digit').forEach(inp => { inp.value = ''; });
  setTimeout(() => {
    const first = document.querySelector('.otp-digit[data-idx="0"]');
    if(first) first.focus();
  }, 200);

  // Start resend timer
  startOtpTimer();
}

function closeOtp(){
  document.getElementById('otpOverlay').classList.remove('open');
  clearInterval(otpTimerInterval);
}

function startOtpTimer(){
  let seconds = 30;
  const timerEl = document.getElementById('otpTimer');
  const resendBtn = document.getElementById('otpResendBtn');
  if(resendBtn){
    resendBtn.disabled = true;
    resendBtn.style.opacity = '0.4';
  }
  if(timerEl) timerEl.textContent = `(${seconds}s)`;

  clearInterval(otpTimerInterval);
  otpTimerInterval = setInterval(() => {
    seconds--;
    if(timerEl) timerEl.textContent = `(${seconds}s)`;
    if(seconds <= 0){
      clearInterval(otpTimerInterval);
      if(timerEl) timerEl.textContent = '';
      if(resendBtn){
        resendBtn.disabled = false;
        resendBtn.style.opacity = '1';
      }
    }
  }, 1000);
}

async function resendOtp(){
  try {
    const res = await fetch(`${API_BASE_URL}/users/auth/resend-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: currentUserEmail, mobile: currentUserMobile })
    });
    const data = await res.json().catch(() => ({}));
    if(!res.ok){
      toast(data.message || 'Could not resend code. Please wait and try again.');
      return;
    }
    toast(data.message || 'New code sent!');
    startOtpTimer();
    document.querySelectorAll('.otp-digit').forEach(inp => { inp.value = ''; });
    const firstDigit = document.querySelector('.otp-digit[data-idx="0"]');
    if(firstDigit) firstDigit.focus();
  } catch (err) {
    toast('Cannot reach server to resend verification code.');
  }
}

async function verifyOtp(){
  const entered = Array.from(document.querySelectorAll('.otp-digit')).map(i => i.value).join('');
  if(entered.length < 6){
    document.getElementById('otpError').textContent = 'Please enter the complete 6-digit code.';
    document.getElementById('otpError').style.display = 'block';
    return;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/users/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: currentUserEmail, mobile: currentUserMobile, otp: entered })
    });
    const data = await res.json().catch(() => ({}));
    if(!res.ok || !data.token){
      document.getElementById('otpError').textContent = data.message || 'Invalid code. Please try again.';
      document.getElementById('otpError').style.display = 'block';
      document.querySelectorAll('.otp-digit').forEach(inp => { inp.value = ''; });
      const first = document.querySelector('.otp-digit[data-idx="0"]');
      if(first) first.focus();
      return;
    }

    closeOtp();
    setUserToken(data.token);
    applyServerUser(data.user);
    const noticeEl = document.getElementById('authNotice');
    if(noticeEl) noticeEl.style.display = 'none';

    toast(pendingAuthAction === 'signup' ? 'Account created — welcome to Ajora!' : 'Welcome back!');
    navigate('account');
  } catch (err) {
    document.getElementById('otpError').textContent = 'Network error verifying code. Please try again.';
    document.getElementById('otpError').style.display = 'block';
  }
}

// OTP digit input auto-advance
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.otp-digit').forEach(input => {
    input.addEventListener('input', (e) => {
      const val = e.target.value.replace(/\D/g, '');
      e.target.value = val;
      if(val && e.target.dataset.idx < 5){
        const next = document.querySelector(`.otp-digit[data-idx="${parseInt(e.target.dataset.idx)+1}"]`);
        if(next) next.focus();
      }
    });
    input.addEventListener('keydown', (e) => {
      if(e.key === 'Backspace' && !e.target.value && e.target.dataset.idx > 0){
        const prev = document.querySelector(`.otp-digit[data-idx="${parseInt(e.target.dataset.idx)-1}"]`);
        if(prev){ prev.focus(); prev.value = ''; }
      }
    });
    // Allow paste
    input.addEventListener('paste', (e) => {
      e.preventDefault();
      const paste = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '').slice(0,6);
      paste.split('').forEach((ch, i) => {
        const digit = document.querySelector(`.otp-digit[data-idx="${i}"]`);
        if(digit) digit.value = ch;
      });
      const lastIdx = Math.min(paste.length, 5);
      const lastDigit = document.querySelector(`.otp-digit[data-idx="${lastIdx}"]`);
      if(lastDigit) lastDigit.focus();
    });
  });
});

function handleLogout(){
  const tok = getUserToken();
  if(tok){
    fetch(`${API_BASE_URL}/users/auth/logout`, {
      method: 'POST',
      headers: getUserAuthHeaders()
    }).catch(()=>{});
  }
  clearUserToken();
  isLoggedIn = false;
  currentUserName = '';
  currentUserEmail = '';
  currentUserMobile = '';
  userProfile = { firstName: '', lastName: '', email: '', mobile: '', birthDate: '', addresses: [], newsletter: true };
  toast('Signed out.');
  navigate('home');
}

async function confirmDeleteAccount(){
  if(!confirm('Are you sure you want to permanently delete your account? This action cannot be undone.')) return;
  try {
    const res = await fetch(`${API_BASE_URL}/users/auth/me`, {
      method: 'DELETE',
      headers: getUserAuthHeaders()
    });
    const data = await res.json().catch(() => ({}));
    if(!res.ok){
      toast(data.message || 'Could not delete account. Please sign in again and retry.');
      return;
    }
    clearUserToken();
    isLoggedIn = false;
    currentUserName = '';
    currentUserEmail = '';
    currentUserMobile = '';
    userProfile = { firstName: '', lastName: '', email: '', mobile: '', birthDate: '', addresses: [], newsletter: true };
    toast(data.message || 'Account permanently deleted.');
    navigate('home');
  } catch (err) {
    toast('Network error while deleting account.');
  }
}

/* ============================================================
   ACCOUNT DASHBOARD
   ============================================================ */
function switchAccountTab(tab){
  currentAccountTab = tab;
  document.querySelectorAll('.sidebar-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  renderAccount();
}

function renderAccount(){
  const wrap = document.getElementById('accountContent');
  const mine = Object.entries(ORDERS).filter(([id,o])=>o.mine);

  if(currentAccountTab === 'details'){
    wrap.innerHTML = renderDetailsTab();
  } else if(currentAccountTab === 'address'){
    wrap.innerHTML = renderAddressTab();
  } else if(currentAccountTab === 'orders'){
    wrap.innerHTML = renderOrdersTab(mine);
  } else if(currentAccountTab === 'settings'){
    wrap.innerHTML = renderSettingsTab();
  }
}

function renderDetailsTab(){
  return `
    <h3 class="acct-section-title">My details</h3>

    <div class="acct-block">
      <h4 class="acct-block-title">Personal Information</h4>
      <div class="acct-form-row">
        <div class="acct-form-field">
          <label for="profFirstName">First Name</label>
          <input type="text" id="profFirstName" value="${escHtml(userProfile.firstName)}" placeholder="Your first name">
        </div>
        <div class="acct-form-field">
          <label for="profLastName">Last Name</label>
          <input type="text" id="profLastName" value="${escHtml(userProfile.lastName)}" placeholder="Your last name">
        </div>
      </div>
      <div class="acct-form-row">
        <div class="acct-form-field">
          <label for="profBirthDate">Birth Date</label>
          <input type="date" id="profBirthDate" value="${escHtml(userProfile.birthDate)}" placeholder="dd/mm/yy">
        </div>
      </div>
      <div class="acct-form-single">
        <div class="acct-form-field">
          <label for="profPhone">Phone Number</label>
          <input type="tel" id="profPhone" value="${escHtml(userProfile.mobile)}" placeholder="9876543210">
          <span class="field-hint">Keep 10-digit format with no spaces and dashes.</span>
        </div>
      </div>
      <button class="btn btn--dark acct-save-btn" onclick="savePersonalInfo()">Save</button>
    </div>

    <div class="acct-block">
      <h4 class="acct-block-title">E-mail address</h4>
      <div class="acct-form-single">
        <div class="acct-form-field">
          <label for="profEmail">E-mail Address</label>
          <input type="email" id="profEmail" value="${escHtml(userProfile.email)}" placeholder="you@example.com">
        </div>
      </div>
      <button class="btn btn--dark acct-save-btn" onclick="saveEmail()">Save</button>
    </div>

    <div class="acct-block">
      <h4 class="acct-block-title">Change Password</h4>
      <div class="acct-form-single">
        <div class="acct-form-field">
          <label for="profCurrentPass">Current Password</label>
          <input type="password" id="profCurrentPass" placeholder="••••••••">
        </div>
      </div>
      <div class="acct-form-row">
        <div class="acct-form-field">
          <label for="profNewPass">New Password</label>
          <input type="password" id="profNewPass" placeholder="Minimum 8 characters" minlength="8">
        </div>
        <div class="acct-form-field">
          <label for="profConfirmPass">Confirm Password</label>
          <input type="password" id="profConfirmPass" placeholder="Repeat new password" minlength="8">
        </div>
      </div>
      <button class="btn btn--dark acct-save-btn" onclick="savePassword()">Update Password</button>
    </div>
  `;
}

function renderAddressTab(){
  const cards = userProfile.addresses.length ? userProfile.addresses.map((addr, i) => `
    <div class="address-card ${i===0 ? 'default' : ''}">
      ${i===0 ? '<span class="address-badge">Default</span>' : ''}
      <p class="address-name">${escHtml(addr.name)}</p>
      <p>${escHtml(addr.line1)}</p>
      ${addr.line2 ? `<p>${escHtml(addr.line2)}</p>` : ''}
      <p>${escHtml(addr.city)}, ${escHtml(addr.state)} ${escHtml(addr.pin)}</p>
      <p>${escHtml(addr.phone)}</p>
      <div class="address-actions">
        <button onclick="editAddress(${i})">Edit</button>
        <button onclick="deleteAddress(${i})">Delete</button>
        ${i!==0 ? `<button onclick="setDefaultAddress(${i})">Set as default</button>` : ''}
      </div>
    </div>
  `).join('') : '';

  return `
    <h3 class="acct-section-title">My address book</h3>
    <div class="address-grid">
      ${cards}
      <button class="add-address-btn" onclick="addNewAddress()">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        Add new address
      </button>
    </div>
  `;
}

function renderOrdersTab(mine){
  return `
    <h3 class="acct-section-title">My orders</h3>
    ${mine.length ? `<div class="orders-list">${mine.map(([id,o])=>`
      <div class="order-card">
        <div><p class="order-id">${escHtml(id)}</p><p class="order-date">${escHtml(o.placedOn)} · ${o.items.length} item${o.items.length>1?'s':''}</p></div>
        <div class="order-right"><span>${money(o.total)}</span><button class="btn btn--outline btn--small" onclick="navigate('track',decodeURIComponent('${encodeURIComponent(id)}'))">Track</button></div>
      </div>`).join('')}</div>`
      : `<div class="empty-state"><p>No orders yet — your future favourites will show up here.</p><button class="btn btn--dark" onclick="navigate('shop')">Start Shopping</button></div>`}
  `;
}

function renderSettingsTab(){
  return `
    <h3 class="acct-section-title">Account settings</h3>

    <div class="acct-block">
      <h4 class="acct-block-title">Newsletter Preferences</h4>
      <div class="acct-form-field" style="flex-direction:row;align-items:center;gap:.8rem;margin-bottom:1.2rem;">
        <input type="checkbox" id="profNewsletter" ${userProfile.newsletter ? 'checked' : ''} style="width:auto;accent-color:var(--gold-deep);">
        <label for="profNewsletter" style="text-transform:none;font-weight:500;font-size:.9rem;">Receive monthly newsletter and exclusive offers</label>
      </div>
      <button class="btn btn--dark acct-save-btn" onclick="saveNewsletter()">Save Preferences</button>
    </div>

    <div class="acct-block">
      <h4 class="acct-block-title">Account Actions</h4>
      <button class="btn btn--outline" onclick="handleLogout()">Sign Out</button>
    </div>

    <div class="settings-danger">
      <h4>Danger Zone</h4>
      <p>Permanently delete your account and all associated data. This action cannot be undone.</p>
      <button class="btn btn--outline" style="border-color:var(--garnet);color:var(--garnet);" onclick="confirmDeleteAccount()">Delete Account</button>
    </div>
  `;
}

// Profile save handlers (synced with MongoDB when authenticated)
async function syncCustomerProfile(patch, okMsg){
  Object.assign(userProfile, patch);
  currentUserName = (userProfile.firstName + ' ' + userProfile.lastName).trim();
  if(!getUserToken()){ toast(okMsg); return; }
  try {
    const res = await fetch(`${API_BASE_URL}/users/auth/me`, {
      method: 'PUT',
      headers: getUserAuthHeaders(),
      body: JSON.stringify(patch)
    });
    const data = await res.json().catch(() => ({}));
    if(!res.ok){ toast(data.message || 'Could not save profile changes.'); return; }
    if(data.user) applyServerUser(data.user);
    toast(okMsg);
  } catch (err) {
    toast('Network error saving profile.');
  }
}
function savePersonalInfo(){
  syncCustomerProfile({
    firstName: document.getElementById('profFirstName').value.trim(),
    lastName: document.getElementById('profLastName').value.trim(),
    birthDate: document.getElementById('profBirthDate').value.trim(),
    mobile: document.getElementById('profPhone').value.trim()
  }, 'Personal information saved.');
}
function saveEmail(){
  syncCustomerProfile({ email: document.getElementById('profEmail').value.trim() }, 'Email address updated.');
}
async function savePassword(){
  const currentPassword = document.getElementById('profCurrentPass').value;
  const newPassword = document.getElementById('profNewPass').value;
  const confirmPass = document.getElementById('profConfirmPass').value;
  if(!currentPassword){ toast('Please enter your current password.'); return; }
  if(newPassword.length < 8){ toast('Password must be at least 8 characters.'); return; }
  if(newPassword !== confirmPass){ toast('Passwords do not match.'); return; }
  try {
    const res = await fetch(`${API_BASE_URL}/users/auth/password`, {
      method: 'PUT',
      headers: getUserAuthHeaders(),
      body: JSON.stringify({ currentPassword, newPassword })
    });
    const data = await res.json().catch(() => ({}));
    if(!res.ok){ toast(data.message || 'Password update failed.'); return; }
    if(data.token) setUserToken(data.token);
    toast('Password updated successfully.');
    document.getElementById('profCurrentPass').value = '';
    document.getElementById('profNewPass').value = '';
    document.getElementById('profConfirmPass').value = '';
  } catch (err) {
    toast('Network error updating password.');
  }
}
function saveNewsletter(){
  syncCustomerProfile({ newsletter: document.getElementById('profNewsletter').checked }, 'Preferences saved.');
}

// Address management
function addNewAddress(){
  const name = prompt('Full name:');
  if(!name) return;
  const line1 = prompt('Address line 1:');
  if(!line1) return;
  const line2 = prompt('Address line 2 (optional):') || '';
  const city = prompt('City:');
  if(!city) return;
  const state = prompt('State:');
  if(!state) return;
  const pin = prompt('PIN code:');
  if(!pin) return;
  const phone = prompt('Phone number:');
  if(!phone) return;
  userProfile.addresses.push({name, line1, line2, city, state, pin, phone});
  syncCustomerProfile({ addresses: userProfile.addresses }, 'Address added.');
  renderAccount();
}
function editAddress(idx){
  const addr = userProfile.addresses[idx];
  const name = prompt('Full name:', addr.name);
  if(!name) return;
  addr.name = name;
  addr.line1 = prompt('Address line 1:', addr.line1) || addr.line1;
  addr.line2 = prompt('Address line 2:', addr.line2) || '';
  addr.city = prompt('City:', addr.city) || addr.city;
  addr.state = prompt('State:', addr.state) || addr.state;
  addr.pin = prompt('PIN code:', addr.pin) || addr.pin;
  addr.phone = prompt('Phone:', addr.phone) || addr.phone;
  syncCustomerProfile({ addresses: userProfile.addresses }, 'Address updated.');
  renderAccount();
}
function deleteAddress(idx){
  if(confirm('Delete this address?')){
    userProfile.addresses.splice(idx, 1);
    syncCustomerProfile({ addresses: userProfile.addresses }, 'Address removed.');
    renderAccount();
  }
}
function setDefaultAddress(idx){
  const [addr] = userProfile.addresses.splice(idx, 1);
  userProfile.addresses.unshift(addr);
  syncCustomerProfile({ addresses: userProfile.addresses }, 'Default address updated.');
  renderAccount();
}

/* ============================================================
   FORMS: CONTACT / NEWSLETTER
   ============================================================ */
async function handleContact(e){
  e.preventDefault();
  const form = e.target;
  const textInputs = form.querySelectorAll('input');
  const textarea = form.querySelector('textarea');
  const payload = {
    name: textInputs[0] ? textInputs[0].value.trim() : '',
    email: textInputs[1] ? textInputs[1].value.trim() : '',
    subject: textInputs[2] ? textInputs[2].value.trim() : '',
    message: textarea ? textarea.value.trim() : ''
  };
  try {
    const res = await fetch(`${API_BASE_URL}/inquiries/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if(!res.ok){
      toast(data.message || 'Could not send message. Please check your entries.');
      return;
    }
    toast(data.message || "Message sent — we'll get back within 24 hours.");
    form.reset();
  } catch (err) {
    toast('Cannot reach server right now. Please try again shortly.');
  }
}
async function handleNewsletter(e){
  e.preventDefault();
  const form = e.target;
  const emailInput = form.querySelector('input[type="email"]');
  const email = emailInput ? emailInput.value.trim() : '';
  try {
    const res = await fetch(`${API_BASE_URL}/inquiries/newsletter`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    const data = await res.json().catch(() => ({}));
    if(!res.ok){
      toast(data.message || 'Please enter a valid email address.');
      return;
    }
    toast(data.message || 'Subscribed! Welcome to the inner circle.');
    form.reset();
  } catch (err) {
    toast('Cannot reach server right now. Please try again shortly.');
  }
}

/* ============================================================
   FAQ ACCORDION
   ============================================================ */
function toggleFAQ(i){
  document.querySelectorAll('.faq-item').forEach((el,idx)=>{
    if(idx===i){ el.classList.toggle('open'); } else { el.classList.remove('open'); }
  });
}

/* ============================================================
   POLICY
   ============================================================ */
function renderPolicy(slug){
  const data = POLICY[slug] || POLICY.shipping;
  const sectionsHtml = Array.isArray(data.sections)
    ? data.sections.map(sec => `
        <div class="policy-section" style="margin-top:1.8rem;">
          <h3 style="font-size:1.08rem;color:var(--espresso);margin-bottom:.65rem;font-family:'Cormorant Garamond','Playfair Display',serif;font-weight:700;letter-spacing:.02em;">${escHtml(sec.heading)}</h3>
          ${(sec.paragraphs || []).map(p => `<p style="margin-bottom:.8rem;line-height:1.75;color:var(--espresso-2);">${escHtml(p)}</p>`).join('')}
          ${Array.isArray(sec.bullets) && sec.bullets.length ? `<ul style="margin:.4rem 0 1rem 1.25rem;display:flex;flex-direction:column;gap:.45rem;color:var(--espresso-2);line-height:1.65;">${sec.bullets.map(b => `<li>${escHtml(b)}</li>`).join('')}</ul>` : ''}
        </div>`).join('')
    : (data.body || []).map(p => `<p>${escHtml(p)}</p>`).join('');

  document.getElementById('policyContent').innerHTML = `
    <span class="eyebrow">Legal · Ajora Collection</span>
    <h2 style="font-size:clamp(1.7rem,3vw,2.2rem);margin-bottom:.4rem;">${escHtml(data.title)}</h2>
    ${data.updated ? `<p style="font-size:.8rem;color:var(--stone);letter-spacing:.04em;text-transform:uppercase;margin-bottom:1.2rem;">${escHtml(data.updated)}</p>` : ''}
    ${data.intro ? `<p style="margin-bottom:1.4rem;line-height:1.75;color:var(--espresso-2);font-weight:500;">${escHtml(data.intro)}</p>` : ''}
    ${sectionsHtml}`;
}

/* ============================================================
   PRODUCT / CATEGORY RENDERING
   ============================================================ */
function productCard(p){
  const safeId = escHtml(p.id);
  const safeName = escHtml(p.name);
  const safeCat = escHtml(p.cat);
  const displayPrice = unitPrice(p);
  const outOfStock = isOutOfStock(p);
  const visualContent = p.image 
    ? `<img src="${escHtml(p.image)}" alt="${safeName}" class="card-photo-img" loading="lazy">` 
    : jewel(p.jewel);
  
  const angleBadge = p.anglesImage 
    ? `<span class="badge-3d-hint" title="3D & Multi-Angle available">3D + All Sides</span>`
    : '';

  return `<div class="card tilt" data-cat="${safeCat}" onclick="${p.image ? `openProductDetail('${safeId}')` : ''}">
    <div class="card-visual card-bg-${safeCat}">
      ${p.badge ? `<span class="badge badge-${escHtml(String(p.badge).toLowerCase())}">${escHtml(p.badge)}</span>` : ''}
      ${angleBadge}
      ${visualContent}
    </div>
    <div class="card-body">
      <p class="card-cat">${escHtml(capitalize(p.cat))}</p>
      <h3 class="card-name">${safeName}</h3>
      <div class="card-row">
        <span class="card-price">${money(displayPrice)}</span>
        <button class="btn-add" data-id="${safeId}" ${outOfStock ? 'disabled' : `onclick="event.stopPropagation();addToCart('${safeId}')"`} aria-label="${outOfStock ? `${safeName} is out of stock` : `Add ${safeName} to cart`}">${outOfStock ? 'Out of Stock' : 'Add to Cart'}</button>
      </div>
    </div>
  </div>`;
}
function renderFeatured(){
  const bestEl = document.getElementById('bestGrid');
  if(!bestEl) return;
  const active = PRODUCTS.filter(p => p && p.status !== 'Inactive');
  const bestsellers = active.filter(p => p.badge === 'Bestseller');
  const otherBadged = active.filter(p => p.badge && p.badge !== 'Bestseller');
  const unbadged = active.filter(p => !p.badge);
  const featured = [...bestsellers, ...otherBadged, ...unbadged].slice(0, 4);
  FEATURED_IDS.length = 0;
  featured.forEach(p => FEATURED_IDS.push(p.id));
  bestEl.innerHTML = featured.length
    ? featured.map(productCard).join('')
    : `<div class="empty-state" style="grid-column:1/-1;"><p>New pieces arriving soon.</p></div>`;
  bindTilts();
}
function renderShop(){
  const pillsEl = document.getElementById('filterPills');
  if(!pillsEl) return;
  pillsEl.innerHTML = ['all', ...CATEGORIES.map(c=>c.id)].map(id=>{
    const label = id === 'all' ? 'All' : CATEGORIES.find(c=>c.id===id).name;
    return `<button class="pill ${currentFilter===id?'active':''}" onclick="setFilter('${id}')">${label}</button>`;
  }).join('');

  const visible = PRODUCTS.filter(p => p && p.status !== 'Inactive');
  let list = currentFilter === 'all' ? visible : visible.filter(p=>p.cat===currentFilter);
  if(searchQuery){ list = list.filter(p=>p.name.toLowerCase().includes(searchQuery.toLowerCase())); }
  const sort = document.getElementById('sortSelect') ? document.getElementById('sortSelect').value : 'featured';
  if(sort === 'low') list.sort((a,b)=>unitPrice(a)-unitPrice(b));
  if(sort === 'high') list.sort((a,b)=>unitPrice(b)-unitPrice(a));

  const grid = document.getElementById('shopGrid');
  if(!grid) return;
  grid.innerHTML = list.length
    ? list.map(productCard).join('')
    : `<div class="empty-state" style="grid-column:1/-1;"><p>${searchQuery ? `No pieces match "${escHtml(searchQuery)}". Try another search or category.` : 'No pieces available in this category yet.'}</p>${searchQuery || currentFilter !== 'all' ? `<button class="btn btn--outline" onclick="searchQuery='';setFilter('all');">Clear Filters</button>` : ''}</div>`;
  bindTilts();
}
function mapApiProduct(p){
  const cat = (p.category || p.cat || 'necklaces').toLowerCase();
  const imgs = Array.isArray(p.images) ? p.images : (p.image ? [p.image] : []);
  return {
    id: p.productId || p._id || p.id,
    mongoId: p._id || p.mongoId,
    name: p.name || '',
    cat,
    brand: p.brand || 'Ajora Collection',
    price: Number(p.price) || 0,
    discountPrice: Number(p.discountPrice) || 0,
    stock: typeof p.stock === 'number' ? p.stock : 0,
    status: p.status || 'Active',
    badge: p.badge || null,
    jewel: p.jewel || cat.replace(/s$/, ''),
    image: imgs[0] || p.image || '',
    images: imgs,
    anglesImage: imgs[1] || p.anglesImage || null,
    has3D: Boolean(p.has3D),
    desc: p.description != null ? p.description : (p.desc || '')
  };
}
async function loadStorefrontProducts(){
  try {
    const res = await fetch(`${API_BASE_URL}/products`);
    if(!res.ok) return;
    const data = await res.json();
    if(data && Array.isArray(data.products)){
      const live = data.products
        .filter(p => p && p.status !== 'Inactive')
        .map(mapApiProduct);
      PRODUCTS.length = 0;
      live.forEach(p => PRODUCTS.push(p));
      let cartChanged = false;
      Object.keys(cart).forEach(id => {
        const prod = PRODUCTS.find(x => x.id === id);
        if(prod && isOutOfStock(prod)){
          delete cart[id];
          cartChanged = true;
        } else if(prod && typeof prod.stock === 'number' && cart[id] > prod.stock){
          cart[id] = prod.stock;
          cartChanged = true;
        }
      });
      if(cartChanged) saveCart();
      renderFeatured();
      renderShop();
      updateCartUI();
    }
  } catch(err){
    console.warn('Could not load live products from backend:', err);
  }
}
window.renderFeatured = renderFeatured;
window.renderShop = renderShop;
window.updateCartUI = updateCartUI;
function setFilter(id){
  currentFilter = id;
  searchQuery = '';
  window.navigate('shop', id === 'all' ? undefined : id);
}
function renderCollections(){
  document.getElementById('collectionsGrid').innerHTML = CATEGORIES.map(c=>`
    <div class="collection-tile tilt" onclick="navigate('shop','${c.id}')">
      <div class="collection-visual">${jewel(c.jewel)}</div>
      <h3>${c.name}</h3>
      <p>${c.blurb}</p>
      <span class="tile-link">Explore →</span>
    </div>`).join('');
  bindTilts();
}

/* ============================================================
   TILT (3D HOVER)
   ============================================================ */
function bindTilts(){
  document.querySelectorAll('.tilt').forEach(el=>{
    if(el._tiltBound) return;
    el._tiltBound = true;
    el.addEventListener('mousemove', tiltMove);
    el.addEventListener('mouseleave', tiltLeave);
  });
}
function tiltMove(e){
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  const px = (e.clientX - r.left)/r.width - 0.5;
  const py = (e.clientY - r.top)/r.height - 0.5;
  el.style.transform = `perspective(700px) rotateX(${(-py*7).toFixed(2)}deg) rotateY(${(px*9).toFixed(2)}deg) translateY(-2px)`;
}
function tiltLeave(e){ e.currentTarget.style.transform = ''; }

/* ============================================================
   PRODUCT DETAIL & MULTI-ANGLE LIGHTBOX MODAL
   ============================================================ */
function openProductDetail(productId, initialTab){
  const p = PRODUCTS.find(x => x.id === productId);
  if(!p) return;
  initialTab = initialTab || 'main';
  const outOfStock = isOutOfStock(p);

  const modal = document.getElementById('productModal');
  const content = document.getElementById('productModalContent');
  const safeId = escHtml(p.id);
  const imgSrc = initialTab === 'angles' && p.anglesImage ? p.anglesImage : (p.image || '');

  content.innerHTML = `
    <div class="modal-grid">
      <div>
        <div class="modal-view-main" id="modalMainDisplay">
          <img id="modalMainImg" src="${escHtml(imgSrc)}" alt="${escHtml(p.name)}">
        </div>
        ${p.anglesImage ? `
          <div class="modal-tabs">
            <button class="modal-tab-btn ${initialTab==='main'?'active':''}" onclick="setModalTab('main','${safeId}')">✨ Product Photo</button>
            <button class="modal-tab-btn ${initialTab==='angles'?'active':''}" onclick="setModalTab('angles','${safeId}')">📐 All Sides (360° Breakdown)</button>
          </div>
        ` : ''}
      </div>
      <div class="modal-info">
        <span class="eyebrow">${escHtml(capitalize(p.cat))}</span>
        <h3>${escHtml(p.name)}</h3>
        <p class="modal-price">${money(unitPrice(p))}</p>
        <p class="modal-desc">${escHtml(p.desc || 'Hand-finished luxury artificial jewellery crafted with 2-micron 22k gold polish.')}</p>
        <ul class="modal-features">
          <li><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg> 22k Gold Micron Polish (Anti-Tarnish)</li>
          <li><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg> Tested for Comfort &amp; Everyday Wear</li>
          <li><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg> Dispatched in 24-48 Hours with Free Shipping</li>
        </ul>
        <button class="btn btn--dark btn--full" ${outOfStock ? 'disabled' : `onclick="addToCart('${safeId}');closeProductModal();"`}>${outOfStock ? 'Out of Stock' : `Add to Bag · ${money(unitPrice(p))}`}</button>
      </div>
    </div>
  `;

  modal.classList.add('open');
}

function setModalTab(tab, productId){
  const p = PRODUCTS.find(x => x.id === productId);
  if(!p) return;
  document.querySelectorAll('.modal-tab-btn').forEach(btn => {
    btn.classList.toggle('active', (tab === 'main' && btn.textContent.includes('Product Photo')) || (tab === 'angles' && btn.textContent.includes('All Sides')));
  });
  const img = document.getElementById('modalMainImg');
  if(img){
    img.src = tab === 'angles' && p.anglesImage ? p.anglesImage : (p.image || '');
  }
}

function closeProductModal(e){
  const modal = document.getElementById('productModal');
  if(!e || e.target === modal || e.target.classList.contains('modal-close-btn')){
    modal.classList.remove('open');
  }
}

/* ============================================================
   STATIC DATA SECTIONS
   ============================================================ */
const TRUST_ITEMS = [
  {icon:`<path d="M12 2l2.5 6.5L21 11l-6.5 2.5L12 20l-2.5-6.5L3 11l6.5-2.5z M12 5.2 L13.7 9.5 L18 11 L13.7 12.5 L12 16.8 L10.3 12.5 L6 11 L10.3 9.5 Z"/>`, title:'PREMIUM QUALITY', sub:'Finest Quality', body:'Artificial Jewellery'},
  {icon:`<path d="M12 1v4 M5 5h14v14H5z M8 11h.01 M16 11h.01 M12 11h.01 M12 14v5 M9 17c0-1.5 3-2 3-3"/>`, title:'AFFORDABLE PRICES', sub:'Stylish Looks at', body:'Best Prices'},
  {icon:`<rect x="1" y="7" width="15" height="11" rx="1.5"/><path d="M16 10h5l3 2.5V18h-8z M16 10h-2"/><circle cx="6.5" cy="20.5" r="2"/><circle cx="19" cy="20.5" r="2"/>`, title:'FAST DELIVERY', sub:'Quick & Safe', body:'Delivery'},
  {icon:`<path d="M12 2l8 3.5v6c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9v-6z M9 12l2 2 4-4"/>`, title:'SECURE SHOPPING', sub:'100% Safe & Secure', body:'Payments'},
];

/* ============================================================
   INIT
   ============================================================ */
document.addEventListener('DOMContentLoaded', ()=>{
  document.getElementById('trustGrid').innerHTML = TRUST_ITEMS.map(t=>`
    <div class="trust-item2">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${t.icon}</svg>
      <div>
        <h4>${t.title}</h4>
        <p class="trust-sub">${t.sub}</p>
        <p class="trust-body">${t.body}</p>
      </div>
    </div>`).join('');

  document.getElementById('homeCatGrid').innerHTML = CATEGORIES.map((c,i)=>{
    const img = ['images/3.png','images/1.png','images/2.png','images/3.png','images/4.png'][i];
    return `
    <a href="#shop/${c.id}" class="cat-card2 tilt" onclick="navigate('shop','${c.id}');return false;">
      <div class="cat-card2-img">
        <img src="${img}" alt="${c.name}" loading="lazy" decoding="async" class="cat-card2-img-src" onerror="this.outerHTML='${jewel(c.jewel)}'">
      </div>
      <div class="cat-card2-foot">
        <h4>${c.name}</h4>
        <span>Shop Now →</span>
      </div>
    </a>`;
  }).join('');

  const phoneLink = document.getElementById('contactPhoneLink');
  if(phoneLink){ phoneLink.textContent = STORE_CONFIG.phone; phoneLink.href = 'tel:' + STORE_CONFIG.phone.replace(/\s+/g, ''); }
  const hoursEl = document.getElementById('contactHoursText');
  if(hoursEl) hoursEl.textContent = STORE_CONFIG.hours;
  const emailLink = document.getElementById('contactEmailLink');
  if(emailLink){ emailLink.textContent = STORE_CONFIG.email; emailLink.href = 'mailto:' + STORE_CONFIG.email; }
  const igEl = document.getElementById('footerInstagram');
  if(igEl) igEl.href = STORE_CONFIG.instagram;
  const fbEl = document.getElementById('footerFacebook');
  if(fbEl) fbEl.href = STORE_CONFIG.facebook;
  const pinEl = document.getElementById('footerPinterest');
  if(pinEl) pinEl.href = STORE_CONFIG.pinterest;
  const waEl = document.getElementById('footerWhatsapp');
  if(waEl) waEl.href = 'https://wa.me/' + String(STORE_CONFIG.whatsapp).replace(/\D/g, '');

  renderFeatured();

  const craftJewelEl = document.getElementById('craftJewel');
  if(craftJewelEl) craftJewelEl.innerHTML = jewel('ring');

  document.getElementById('testimonialGrid').innerHTML = TESTIMONIALS.map(t=>`
    <div class="testimonial">
      <p class="t-quote">"${t.quote}"</p>
      <p class="t-name">${t.name} <span>· ${t.city}</span></p>
    </div>`).join('');

  document.getElementById('faqList').innerHTML = FAQS.map((f,i)=>`
    <div class="faq-item">
      <button class="faq-q" onclick="toggleFAQ(${i})"><span>${f.q}</span><span class="faq-chevron">⌄</span></button>
      <div class="faq-a" id="faqA${i}"><p>${f.a}</p></div>
    </div>`).join('');

  renderShop();
  renderCollections();
  renderPolicy('shipping');
  bindTilts();
  updateCartUI();
  loadStorefrontProducts();
  restoreCustomerSession();

  const initialRoute = parseRouteHash(window.location.hash);
  if(initialRoute.pageId !== 'home' || initialRoute.param){
    window.navigate(initialRoute.pageId, initialRoute.param);
  }
});
