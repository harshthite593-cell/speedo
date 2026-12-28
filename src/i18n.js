import { supplementalTranslations } from "./i18nSupplemental.js";
import { uiTranslations } from "./i18nUi.js";
import { progressTranslations } from "./i18nProgress.js";
import { rideSafetyTranslations } from "./i18nRideSafety.js";
import { aiTranslations } from "./i18nAi.js";

// i18n.js
export const translations = {
  en: {
    // Hero speedo_info_chip_beta: "Solapur traffic & parking assistant",
     contact_chip_label: "Contact & reports",
  contact_title: "Contact Speedo team",// stats / impact
stats_traffic_title: "Top traffic hotspots this month",
stats_traffic_subtitle:
  "These junctions reported the highest number of traffic alerts on Speedo.",
stats_traffic_bar_label: "Traffic alerts",
stats_incidents_suffix: "alerts",
stats_traffic_empty: "No traffic alerts recorded for this month yet.",

stats_loading: "Loading data...",

impact_title: "Speedo impact on your city",
impact_subtitle:
  "Every shared ride reduces congestion, pollution, and fuel wastage.",
impact_note:
  "Estimates are approximate based on ride count and average savings per ride.",

  contact_subtitle:
    "Share traffic issues, parking problems, or general feedback so we can keep Speedo useful for Solapur riders.",

  contact_form_title: "Send a report or message",
  contact_form_text:
    "Use this form to report a traffic hotspot, parking difficulty, or app‑related issue. For emergencies, always contact local authorities directly.",

  contact_field_name: "Your name",
  contact_field_name_placeholder: "Enter your name",
  contact_field_email: "Email (optional)",
  contact_field_email_placeholder: "you@example.com",
  contact_field_type: "What is this about?",
  contact_field_type_option_traffic: "Traffic / hotspot report",
  contact_field_type_option_parking: "Parking related",
  contact_field_type_option_feedback: "Suggestion / feedback",
  contact_field_type_option_issue: "App issue / bug",
  contact_field_message: "Details",
  contact_field_message_placeholder:
    "Describe the place, time, and what you noticed. For example: \"Heavy traffic near XYZ chowk around 6 PM, lane blocked by construction.\"",

  contact_button_submit: "Send to Speedo",
  contact_button_submitting: "Sending…",
  contact_success_message:
    "Thank you for your message. The Speedo team will review it as soon as possible.",

  contact_info_title: "Other ways to reach us",
  contact_info_text:
    "If your issue is not urgent, the form is the easiest way to reach us. You can also use the contact options below when needed.",

  contact_info_support: "General support",
  contact_info_police: "Traffic police coordination",
  contact_info_police_text:
    "For direct coordination, please use your official internal channels. Speedo is designed to work alongside existing police systems.",
  contact_info_app_title: "About the Speedo app",
  contact_info_app_text:
    "Speedo is a pilot project focused on Solapur. The bike remix icon you see in the app represents Speedo guiding two‑wheelers through real city traffic.",

  contact_info_disclaimer:
    "Important: Speedo does not replace emergency services. In any accident or life‑threatening situation, contact the police or ambulance helpline immediately.",
  speedo_info_title: "How Speedo works",
  speedo_info_subtitle:
    "Speedo uses official traffic updates, real parking data, and a smart map to guide riders through Solapur with fewer surprises.",

  speedo_info_badge_realtime: "Bike‑first, realtime‑aware",

  speedo_info_how_title: "What Speedo actually does",
  speedo_info_how_text:
    "Speedo is a smart assistant for Solapur roads. It listens to trafficUpdates created by traffic police, combines them with parking data and busy‑route patterns, and then highlights the safest and most practical paths for you. The bike remix icon you see is the Speedo symbol – a reminder that the experience is tuned for two‑wheelers and city riders.",

  speedo_info_card_reports_title: "Live trafficUpdates",
  speedo_info_card_reports_text:
    "Traffic police can create trafficUpdates from the ground whenever they see a jam, accident, diversion, or event. Speedo shows these updates on the map so riders can avoid sudden blocks and pick better turns before they reach the hotspot.",

  speedo_info_card_hotspots_title: "Always‑busy hotspots",
  speedo_info_card_hotspots_text:
    "Some chowks and stretches in Solapur stay crowded almost every day. Speedo stores these as hotspots and marks them with the Speedo bike symbol on the traffic map, even when there is no fresh alert, so you can mentally prepare for slow sections in advance.",

  speedo_info_card_guidance_title: "Route & parking guidance",
  speedo_info_card_guidance_text:
    "Along with hotspots, Speedo shows nearby parking areas and filters them into public, private, mall, and open spaces. This helps you decide not just which road to take, but also where you can realistically stop your bike once you reach that area.",

  speedo_info_data_title: "Where Speedo’s data comes from",
  speedo_info_data_text:
    "To stay trusted, Speedo never depends on random reports alone. It mixes verified traffic inputs with open map data and observed patterns from Solapur’s roads.",

  speedo_info_data_item_police_title: "Traffic police dashboard",
  speedo_info_data_item_police:
    "Authorized officers log into the Speedo dashboard and create or close trafficUpdates. These updates power the red hotspot markers and keep the app aligned with what police actually see on the road.",

  speedo_info_data_item_parking_title: "Parking from map sources",
  speedo_info_data_item_parking:
    "Speedo fetches parking locations from open mapping sources and classifies them into public, private, mall, and open areas. On the parking page, all valid parkings are shown with a dark‑green marker so bike riders can quickly spot options near their route.",

  speedo_info_data_item_history_title: "Historical congestion",
  speedo_info_data_item_history:
    "When the same chowks or corridors show congestion again and again, Speedo treats them as historically busy routes. These patterns influence how hotspots are displayed and which areas are highlighted as \"mostly traffic\" zones.",

  speedo_info_features_title: "What you can do with Speedo",
  speedo_info_features_traffic_title: "View traffic hotspots",
  speedo_info_features_traffic_text:
    "Open the traffic map to see the Speedo bike icon on busy chowks and stretches. These markers represent either live trafficUpdates from police or places that are almost always slow.",

  speedo_info_features_parking_title: "Find parking in seconds",
  speedo_info_features_parking_text:
    "Use the parking page to see dark‑green parking markers around Solapur. Filters help you focus on public, private, mall, or open spaces based on where you want to park your bike.",

  speedo_info_features_hotspots_title: "Use verified information",
   hotspots_title: "Traffic Hotspots in Solapur",
  hotspots_subtitle:
    "Live view of chowks that frequently face congestion. Use this map to plan safer and smarter routes with Speedo.",
  hotspots_badge_high: "High congestion",
  hotspots_badge_medium: "Medium congestion",
  hotspots_badge_low: "Low congestion",

  hotspots_list_title: "Today's busy spots",
  hotspots_list_subtitle:
    "Tap on any hotspot card or marker to know what’s causing the slowdown and when to avoid it.",

  hotspot_1_title: "Central Bus Stand – Peak Hour Slowdown",
  hotspot_1_description:
    "Heavy buses, autos and local traffic. Expect slow movement between 8–11 AM and 5–9 PM.",

  hotspot_2_title: "NH 65 Junction – Mixed City & Highway Flow",
  hotspot_2_description:
    "Cross movement of city vehicles and highway trucks. Plan some buffer time during evenings.",

  hotspot_3_title: "Market Area Junction – Evening Crowd Zone",
  hotspot_3_description:
    "Busy market streets with parked vehicles and two‑wheelers. Crowded especially from 6–9 PM.",

  hotspot_tip:
    "Speedo tip: open this map before starting your ride to avoid surprise jams.",
  speedo_info_features_hotspots_text:
    "Because the most critical updates come from traffic police, you see fewer fake alerts and more accurate information about diversions, blocks, and heavy traffic areas.",

  speedo_info_features_safety_title: "Ride smoother and safer",
  speedo_info_features_safety_text:
    "When you already know where traffic usually builds up, you can choose better timings, safer lane changes, and calmer routes instead of reacting at the last second.",

  speedo_info_solapur_title: "Built around Solapur city",
  speedo_info_solapur_text:
    "Speedo is designed for Solapur first – from busy chowks and markets to highways like Pune–Solapur and Solapur–Vijayapura. Over time, more hotspots, police inputs, and parking points will make the bike remix icon on your map a true local guide for everyday rides."
,
    
    hero_title: "Share rides. Reduce traffic. Make your city safer.",
    hero_subtitle:
      "Speedo connects citizens, riders, and traffic police to cut congestion, improve parking, and keep rides safe in your city.",
    start_passenger: "Start as Passenger",
    start_rider: "Start as Rider",
    police_login: "Traffic Police / SMC Login",

    // How Speedo helps
    helps_title: "How Speedo helps your city",
    helps_smarter: "Smarter Rides",
    helps_smarter_desc:
      "Book verified riders, track live location, and share your route with family.",
    helps_traffic: "Traffic Intelligence",
    helps_traffic_desc:
      "Live reports from users and police turn into a city‑level traffic heatmap.",
    helps_parking: "Parking Guidance",
    helps_parking_desc:
      "Find nearby parking, open spaces, and private lots directly on the map.",
    helps_emergency: "Emergency Ready",
    helps_emergency_desc:
      "One‑tap emergency button connects you to a dedicated police line.",

    // Snapshot
    snapshot_title: "Live city snapshot",
    snapshot_subtitle:
      "Top congested hotspots based on live reports from users and traffic police.",
    snapshot_hotspot_1: "Shivaji Chowk – High",
    snapshot_hotspot_2: "Station Road – Medium",
    snapshot_hotspot_3: "Market Circle – Low",
    snapshot_map_title: "City traffic & parking preview",

    // Safety strip
    safety_title: "Built for safety first",
    safety_point_1:
      "Verified riders with manual document checks by traffic police.",
    safety_point_2: "One‑tap emergency button during rides.",
    safety_point_3: "Dedicated police line for Speedo alerts.",
    safety_preview: "Emergency screen preview",
    safety_current_ride: "Current ride: Shivaji Chowk → Station Road",
    safety_button: "Emergency call to Traffic Police",

    // How it works
    how_title: "How it works",
    how_passengers_title: "For Passengers",
    how_passengers_1: "Search and choose a verified ride on your route.",
    how_passengers_2: "Track your ride live on the map.",
    how_passengers_3: "Rate your experience and earn rewards.",
    how_riders_title: "For Riders",
    how_riders_1: "Create a ride with your route and time.",
    how_riders_2: "Get matching passengers and start the trip.",
    how_riders_3: "Earn rewards as you help reduce traffic.",

    // Stats
    stats_title: "Speedo impact",
    stats_users: "Users joined",
    stats_rides: "Rides completed",
    stats_carbon: "Approx. carbon reduced",
    stats_fuel: "Fuel saved",
    stats_completed_rides: "Completed trips",
    stats_crowd_reports: "Verified community reports",
    stats_note:
      "These metrics update as more users join and complete rides.",

    // Rewards
    rewards_title: "Ride more, earn more",
    rewards_subtitle:
      "Complete rides and get gifts, discounts, and badges as a thank you for making the city better.",
    rewards_label: "Your next reward",
    rewards_progress: "3 / 10 rides completed for your next gift.",

    // Roles
    roles_title: "For Traffic Police & City Authorities",
    roles_panel_title: "Traffic Control Panel",
    roles_panel_text:
      "View live reports, approve riders, and see congestion patterns in one place.",
    roles_panel_button: "Open Traffic Dashboard",
    roles_city_title: "City Analytics",
    roles_city_text:
      "Access heatmaps, time trends, and parking pressure zones to support smarter planning decisions.",

    // Footer
    footer_tagline: "Smart, safe city rides & traffic control.",
    footer_privacy: "Privacy",
    footer_terms: "Terms",
    footer_made_in: "Made in Solapur for Indian cities.",
    nav_home: "Home",
    nav_how_it_works: "How it works",
    nav_traffic_map: "Traffic map",
    nav_parking: "Parking",
    nav_speedo_stats: "Speedo stats",
    nav_roadside: "Roadside help",
    nav_contact: "Contact",
    nav_traffic_police: "Traffic Police / SMC",
    nav_login: "Login",
    nav_signup: "Sign up",
    // inside translations.en
pass_title: "Find a ride in Solapur",
pass_subtitle:
  "Select your route, see trusted local riders, and request a safe bike ride.",

pass_accepted_badge: "Ride accepted by:",
pass_label_contact: "Contact",
pass_label_vehicle_no: "Vehicle number",
pass_label_charge: "Charge",
pass_value_no_phone: "no phone",
pass_value_not_provided: "not provided",
pass_confirm_vehicle_text:
  "I confirm this vehicle registration matches the actual vehicle that arrived for pickup.",

pass_controls_title: "Ride controls",
pass_controls_hint: "Confirm vehicle to enable controls",
pass_btn_in_progress: "Ride in progress",
pass_btn_start: "Start ride",
pass_btn_end: "End ride",
pass_btn_emergency: "Emergency (Call 100)",

pass_pending_title: "Waiting for a rider to accept your request",
pass_pending_sub:
  "Your request has been sent to nearby riders. We’ll update this section as soon as someone accepts.",

pass_form_title: "Search routes",
pass_form_help:
  "Pick a popular landmark as your pickup and drop to find the closest matching rides.",
pass_pickup_label: "Pickup",
pass_pickup_placeholder: "Pickup",
pass_drop_label: "Drop",
pass_drop_placeholder: "Drop point",
pass_time_label: "Preferred time",
pass_search_button: "Search routes",

pass_routes_title: "Available routes",
pass_routes_subtitle:
  "Browse riders going along your route and request a seat with one tap.",
pass_routes_empty:
  "No routes found yet. Try changing your pickup, drop, or preferred time.",

pass_rider_label: "Rider",
pass_rating_none: "No rating yet",
pass_meta_vehicle: "Vehicle no",
pass_meta_seats: "Seats",
pass_meta_charge: "Charge",
pass_value_not_set: "Not set",
pass_request_button: "Request seat",

pass_rating_title: "Rate your rider",
pass_rating_rider_label: "Rider:",
pass_rating_field_label: "Rating (1–5)",
pass_rating_submit: "Submit rating",
pass_rating_cancel: "Cancel",

// toasts
pass_toast_fill_fields: "Please fill pickup, drop, and time.",
pass_toast_no_routes: "No routes found for this selection.",
pass_toast_search_error: "Error searching routes. Please try again.",
pass_toast_login: "Please login to request a seat.",
pass_toast_request_sent: "Request sent to rider.",
pass_toast_request_error:
  "Error sending request. Please try again.",
pass_toast_confirm_vehicle:
  "Please confirm the vehicle number first.",
pass_toast_ride_started: "Ride started.",
pass_toast_start_first: "Please start the ride first.",
pass_toast_rider_missing: "Rider info missing.",
pass_toast_rating_invalid:
  "Please select a rating between 1 and 5.",
pass_toast_rating_thanks:
  "Thank you for rating your rider.",
pass_toast_rating_error:
  "Error saving rating. Please try again.",
  // translations.en
rider_title: "Share your route with passengers",
rider_subtitle:
  "Create a ride, set your time window and seats, and get matching passengers along your daily route.",

rider_verification_title: "Rider verification status",
rider_verification_text:
  "Rider accounts are verified by the traffic police using the licence uploaded at signup. Verified riders can create routes and get more visibility and trust.",

rider_status_none: "Not submitted",
rider_status_pending: "Under review",
rider_status_verified: "Verified rider",
rider_status_rejected: "Rejected – update documents",

rider_traffic_label: "Latest traffic update",
rider_form_title: "Create a new ride",
rider_form_help:
  "Pick your usual pickup and drop points, choose a time window, and set how many seats you want to offer.",

rider_pickup_label: "Pickup",
rider_pickup_placeholder: "Select pickup point",
rider_drop_label: "Drop",
rider_drop_placeholder: "Select drop point",
rider_start_time_label: "Start time (window from)",
rider_end_time_label: "End time (window to)",
rider_seats_label: "Seats available",
rider_charge_label: "Charge (₹ per seat)",
rider_create_button: "Create route",

rider_requests_title: "Incoming ride requests",
rider_requests_subtitle:
  "Passengers who match your route can request a seat. Accept the ones you can safely serve.",
rider_requests_empty:
  "No requests yet. Once passengers search your route, their requests will appear here.",

rider_request_passenger_id: "Passenger ID:",
rider_request_route_id: "Route ID:",
rider_request_accept: "Accept",
rider_request_reject: "Reject",

// toasts
rider_toast_login: "Please login as a rider to create routes.",
rider_toast_fill_fields:
  "Please fill pickup, drop, start time, and end time.",
rider_toast_charge_invalid: "Please enter a valid charge per seat.",
rider_toast_time_not_allowed:
  "Rides are allowed only between 6 AM and 10 PM.",
rider_toast_created: "Route created successfully.",
rider_toast_create_error:
  "Error creating route. Please try again.",
rider_toast_accept: "Request accepted. Passenger will see your details.",
rider_toast_accept_error:
  "Error accepting request. Please try again.",
rider_toast_reject: "Request rejected.",
rider_toast_reject_error:
  "Error rejecting request. Please try again.",
  // translations.en

// login screen
police_login_title: "Traffic Police Access",
police_login_subtitle:
  "Secure panel for Solapur traffic police to publish live route advisories for Speedo riders and passengers.",
police_login_id_label: "Police ID",
police_login_id_placeholder: "Enter official ID",
police_login_password_label: "Password",
police_login_password_placeholder: "Enter password",
police_login_button: "Login as police",
police_login_note:
  "This panel is restricted to authorised officers only. All actions are logged with timestamp.",

// main panel
police_panel_title: "Traffic Police Panel",
police_panel_subtitle:
  "Publish short-term traffic alerts that appear instantly for riders and passengers in the Speedo app.",

police_hotspot_label: "Traffic hotspot",
police_hotspot_placeholder: "Select hotspot / area",

police_reason_label: "Reason for traffic",
police_reason_placeholder: "Select reason",
police_reason_accident: "Accident",
police_reason_vehicle_jam: "Vehicle congestion",
police_reason_roadwork: "Road work / construction",
police_reason_public_function: "Public function / rally",
police_reason_weather_disaster: "Weather / disaster",
police_reason_checkpoint: "Police checkpoint",
police_reason_other: "Other",

police_msg_label: "Traffic update message",
police_msg_placeholder:
  "Example: Heavy jam at Saat Rasta and Market Yard due to accident. Use Hotgi Road till 9:00 PM.",

police_duration_label: "Active for (minutes)",
police_post_button: "Post traffic update",

// preview
police_preview_title: "How riders will see this",
police_preview_text:
  "Your alert is shown as a live banner inside the Speedo app for all users in Solapur during the selected duration.",
police_preview_point_1:
  "Helps divert riders away from jams, accidents, or blockades.",
police_preview_point_2:
  "Visible to both passengers and riders in real time.",
police_preview_point_3:
  "Automatically expires after the time you set.",
police_preview_tip:
  "Tip: Keep messages short, clear, and include key landmarks and times.",

// toasts
police_toast_login_ok: "Logged in as traffic police.",
police_toast_login_fail: "Invalid police credentials.",
police_toast_msg_required: "Enter a traffic update message.",
police_toast_duration_invalid: "Enter a valid duration in minutes.",
police_toast_hotspot_required: "Select a traffic hotspot.",
police_toast_reason_required: "Select a reason for traffic.",
police_toast_update_ok: "Traffic update posted.",
police_toast_update_error:
  "Error posting update. Please try again.",
  // roadside assistance: nearby repair shops and towing services
  roadside_title: "Nearby repair & towing",
  roadside_subtitle:
    "Stranded with a breakdown? Pick a nearby mechanic or towing service, explain the issue in one short brief, and reach them with a single tap.",
  roadside_emergency_note:
    "For accidents or injuries call 112 immediately. Speedo helps you reach local repair and towing services — it does not replace emergency services.",
  roadside_demo_note:
    "Showing sample contacts because live service data is unavailable. Authorities can add real services once Firebase is configured.",
  roadside_step_help_title: "1. Explain your emergency",
  roadside_step_pick_title: "2. Choose a nearby service",
  roadside_field_place: "Where are you stranded?",
  roadside_field_place_placeholder: "Select a place",
  roadside_field_issue: "What happened?",
  roadside_field_issue_placeholder: "Select the problem",
  roadside_field_vehicle: "Your vehicle",
  roadside_field_note: "Extra details (optional)",
  roadside_field_note_placeholder: "e.g. near the flyover, rear wheel does not move",
  roadside_empty: "No repair or towing services added yet. Authorities can add them from this page.",
  roadside_live: "Available now",
  roadside_away: "Currently away",
  roadside_choose: "Choose",
  roadside_choose_other: "Choose another service",
  roadside_contact_title: "3. Contact {{name}}",
  roadside_explain_hint:
    "Read or send this short brief so the mechanic understands your emergency before arriving.",
  roadside_call: "Call now",
  roadside_whatsapp: "Send on WhatsApp",
  roadside_copy: "Copy brief",
  roadside_copy_ok: "Brief copied. Paste it into SMS or WhatsApp.",
  roadside_copy_fail: "Could not copy. Select and copy the text manually.",
  roadside_logged_ok: "Request logged so police can see breakdown patterns.",
  roadside_logged_fail: "Could not log the request, but the contact options still work.",
  roadside_mark_handled: "Mark handled",
  roadside_handled_ok: "Request marked as handled. Thanks for closing the loop.",
  roadside_handled_fail: "Could not update the request.",
  roadside_status_open: "Request logged — open",
  roadside_status_resolved: "Request handled",
  roadside_signin_note: "Sign in to log a trackable request — calling and WhatsApp work without an account.",
  roadside_signin_action: "Sign in",
  roadside_error_place_required: "Select where you are stranded first.",
  roadside_error_issue_required: "Select what happened first.",
  roadside_message_line_1: "Vehicle emergency: {{vehicle}} — {{issue}}",
  roadside_message_line_location: "Location: {{place}}",
  roadside_message_line_note: "Details: {{note}}",
  roadside_message_line_via: "Sent via Speedo. Please send help to this location.",
  roadside_issue_flat_tyre: "Flat tyre",
  roadside_issue_battery: "Battery dead",
  roadside_issue_fuel: "Out of fuel",
  roadside_issue_engine: "Engine trouble",
  roadside_issue_brakes: "Brake problem",
  roadside_issue_accident: "Accident",
  roadside_issue_towing: "Need towing",
  roadside_issue_other: "Something else",
  roadside_vehicle_bike: "Bike",
  roadside_vehicle_car: "Car",
  roadside_vehicle_auto: "Auto",
  roadside_vehicle_other: "Other",
  roadside_service_repair: "Repair",
  roadside_service_towing: "Towing",
  roadside_service_tyre: "Tyre",
  roadside_service_battery: "Battery",
  roadside_service_fuel: "Fuel",
  roadside_service_other: "Other",
  roadside_admin_title: "Manage service directory",
  roadside_admin_note:
    "Police and admins add verified repair and towing services and toggle their availability.",
  roadside_admin_field_name: "Service name",
  roadside_admin_name_placeholder: "e.g. Sai Auto Works",
  roadside_admin_field_phone: "Phone (digits only)",
  roadside_admin_field_services: "Services offered",
  roadside_admin_field_note: "Note (optional)",
  roadside_admin_note_placeholder: "e.g. Open till 10 PM",
  roadside_admin_add: "Add service",
  roadside_admin_added: "Service added to the city directory.",
  roadside_admin_error: "Could not add the service. Check the fields and try again.",
  roadside_admin_error_name: "Enter the service name.",
  roadside_admin_error_phone: "Enter a valid phone number (10 to 15 digits).",
  roadside_admin_error_place: "Select the place of the service.",
  roadside_admin_error_services: "Select at least one service type.",
  roadside_admin_availability: "Availability",
  roadside_admin_set_live: "Set available",
  roadside_admin_set_away: "Set away",
  roadside_admin_update_ok: "Availability updated.",
  roadside_admin_update_fail: "Could not update availability.",
  emergency_roadside_link: "Vehicle breakdown? Find nearby repair & towing →",


  // community traffic reports
  crowd_section_title: "Community traffic reports",
  crowd_section_subtitle:
    "Spotted a jam or blockage? Report it in one tap. Traffic police verify every report before it influences public alerts and AI forecasts.",
  crowd_privacy_note:
    "Reports contain only the place, type, and your note — no location tracking or personal data is published.",
  crowd_signin_note: "Sign in to report traffic and see verified community reports.",
  crowd_signin_action: "Sign in",
  crowd_field_place: "Where did you notice it?",
  crowd_field_place_placeholder: "Select a place",
  crowd_field_kind: "What is happening?",
  crowd_field_kind_placeholder: "Select a type",
  crowd_field_severity: "How bad is it?",
  crowd_field_severity_placeholder: "Select severity",
  crowd_field_note: "Add a short note (optional)",
  crowd_field_note_placeholder: "e.g. water logging on one side, buses diverted",
  crowd_field_duration: "How long might it last? (minutes)",
  crowd_kind_jam: "Traffic jam",
  crowd_kind_construction: "Roadwork or construction",
  crowd_kind_event: "Event or crowd",
  crowd_kind_hazard: "Hazard or obstruction",
  crowd_kind_other: "Something else",
  crowd_severity_low: "Low",
  crowd_severity_medium: "Medium",
  crowd_severity_high: "High",
  crowd_status_pending: "Pending review",
  crowd_status_verified: "Verified",
  crowd_status_rejected: "Not confirmed",
  crowd_submit: "Send report",
  crowd_submitting: "Sending…",
  crowd_success_toast: "Report sent. Traffic police will verify it shortly.",
  crowd_error_toast: "Could not send the report. Please try again.",
  crowd_error_place_required: "Select the place where you noticed the issue.",
  crowd_error_kind_required: "Select what is happening.",
  crowd_error_severity_required: "Select how bad it is.",
  crowd_error_duration_invalid: "Enter a duration between 15 and 360 minutes.",
  crowd_error_note_long: "Keep the note under 200 characters.",
  crowd_list_title: "Verified community reports",
  crowd_list_empty: "No verified community reports right now.",
  crowd_list_error: "Community reports are unavailable right now.",
  crowd_expires_note: "Auto-clears",
  crowd_police_title: "Community report queue",
  crowd_police_subtitle:
    "Verify genuine reports or reject noise. Verified reports feed public alerts and AI demand forecasts.",
  crowd_police_empty: "No community reports are waiting for review.",
  crowd_police_error: "The report queue is unavailable right now.",
  crowd_police_verify: "Verify",
  crowd_police_reject: "Reject",
  crowd_police_verified_toast: "Report verified and published to the city feed.",
  crowd_police_rejected_toast: "Report rejected.",
  crowd_police_action_error: "Could not update the report. Please try again.",




  },

  mr: {
     contact_chip_label: "संपर्क आणि रिपोर्ट",
  contact_title: "स्पीडो टीमशी संपर्क करा",
  contact_subtitle:
    "ट्रॅफिक समस्या, पार्किंग अडचण किंवा इतर फीडबॅक शेअर करा, जेणेकरून स्पीडो सोलापूरमधील रायडर्ससाठी अधिक उपयोगी होईल.",

  contact_form_title: "रिपोर्ट / संदेश पाठवा",
  contact_form_text:
    "या फॉर्मचा वापर ट्रॅफिक हॉटस्पॉट, पार्किंग अडचण किंवा अॅप‑संबंधित समस्या सांगण्यासाठी करा. आपत्कालीन परिस्थितीत नेहमी थेट पोलिस किंवा आपत्कालीन सेवेशी संपर्क करा.",

  contact_field_name: "तुमचं नाव",
  stats_traffic_title: "या महिन्यातील सर्वाधिक ट्रॅफिक हॉटस्पॉट",
stats_traffic_subtitle:
  "स्पीडोवरून सर्वाधिक ट्रॅफिक अलर्ट ज्या चौकांसाठी आले आहेत ते येथे दिसतात.",
stats_traffic_bar_label: "ट्रॅफिक अलर्ट",
stats_incidents_suffix: "अलर्ट",
stats_traffic_empty: "या महिन्यासाठी अजून कोणतेही ट्रॅफिक अलर्ट नोंदलेले नाहीत.",

stats_loading: "माहिती लोड होत आहे...",

impact_title: "तुमच्या शहरातील स्पीडोचा परिणाम",
impact_subtitle:
  "प्रत्येक शेअर्ड राइडमुळे ट्रॅफिक, प्रदूषण आणि इंधन वाया जाणे कमी होण्यास मदत होते.",
impact_note:
  "ही मोजमापे अंदाजे आहेत, राइड संख्येवर आणि प्रति राइड सरासरी बचतीवर आधारित.",

  contact_field_name_placeholder: "तुमचं नाव लिहा",
  contact_field_email: "ईमेल (ऐच्छिक)",
  contact_field_email_placeholder: "you@example.com",
  contact_field_type: "हा रिपोर्ट कशाबद्दल आहे?",
  contact_field_type_option_traffic: "ट्रॅफिक / हॉटस्पॉट रिपोर्ट",
  contact_field_type_option_parking: "पार्किंग संबंधित",
  contact_field_type_option_feedback: "सूचना / फीडबॅक",
  contact_field_type_option_issue: "अॅप समस्या / बग",
  contact_field_message: "तपशील",
  contact_field_message_placeholder:
    "ठिकाण, वेळ आणि काय दिसलं ते लिहा. उदा. \"सायं. ६ वाजता XYZ चौकाजवळ जास्त ट्रॅफिक, कामामुळे एक लेन बंद.\"",

  contact_button_submit: "स्पीडोकडे पाठवा",
  contact_button_submitting: "पाठवत आहोत…",
   hotspots_title: "सोलापूरमधील महत्त्वाचे ट्रॅफिक हॉटस्पॉट",
  hotspots_subtitle:
    "जिथे नेहमी गर्दी होते अशा चौकांचे लाईव्ह दृश्य. स्पीडो वापरून सुरक्षित आणि स्मार्ट मार्ग निवडा.",
  hotspots_badge_high: "जास्त गर्दी",
  hotspots_badge_medium: "मध्यम गर्दी",
  hotspots_badge_low: "कमी गर्दी",

  hotspots_list_title: "आजचे व्यस्त चौक",
  hotspots_list_subtitle:
    "कोणत्याही कार्ड किंवा मार्करवर टॅप करून गर्दीचे कारण आणि टाळण्याची वेळ पहा.",

  hotspot_1_title: "सेंट्रल बस स्टँड – पीक तास गर्दी",
  hotspot_1_description:
    "जड बस, ऑटो आणि स्थानिक वाहनांमुळे ८–११ सकाळी आणि ५–९ संध्याकाळी वेग कमी असतो.",

  hotspot_2_title: "NH 65 जंक्शन – शहर + हायवे वाहतूक",
  hotspot_2_description:
    "शहरातील आणि हायवेवरील वाहनांची क्रॉस हालचाल. संध्याकाळी थोडा जास्त वेळ गृहित धरा.",

  hotspot_3_title: "मार्केट एरिया जंक्शन – संध्याकाळची गर्दी",
  hotspot_3_description:
    "बाजारातील वाहने आणि पार्किंगमुळे ६–९ संध्याकाळी रस्ता जास्त भरलेला असतो.",

  hotspot_tip:
    "स्पीडो टीप: प्रवास सुरू करण्यापूर्वी हा नकाशा उघडा आणि अनपेक्षित ट्रॅफिक टाळा.",
  contact_success_message:
    "तुमच्या संदेशाबद्दल धन्यवाद. स्पीडो टीम तुमचा रिपोर्ट शक्य तितक्या लवकर पाहील.",

  contact_info_title: "इतर संपर्क पर्याय",
  contact_info_text:
    "तुमचा मुद्दा फार तातडीचा नसेल तर हा फॉर्म वापरणं सर्वात सोपं आहे. खाली दिलेली माहिती गरजेनुसार वापरू शकता.",

  contact_info_support: "जनरल सपोर्ट",
  contact_info_police: "ट्रॅफिक पोलिस समन्वय",
  contact_info_police_text:
    "थेट समन्वयासाठी कृपया तुमचे अधिकृत अंतर्गत चॅनल्स वापरा. स्पीडो विद्यमान पोलिस सिस्टमसोबत काम करण्यासाठी तयार केले आहे.",
  contact_info_app_title: "स्पीडो अॅपबद्दल",
  contact_info_app_text:
    "स्पीडो हे सोलापूरसाठी तयार केलेलं पायलट प्रोजेक्ट आहे. अॅपमध्ये दिसणारं बाइक रिमिक्स चिन्ह म्हणजे शहरातील रिअल ट्रॅफिकमधून दोन‑चाकींना मार्गदर्शन करणारा स्पीडो.",

  contact_info_disclaimer:
    "महत्त्वाचे: स्पीडो आपत्कालीन सेवेची जागा घेत नाही. अपघात किंवा जीवघेणी परिस्थिती असल्यास लगेच पोलिस किंवा अॅम्ब्युलन्स हेल्पलाइनला संपर्क करा.",
    // fill with Marathi, same keys
     speedo_info_chip_beta: "सोलापूर ट्रॅफिक आणि पार्किंग सहाय्यक",
  speedo_info_title: "स्पीडो कसे काम करते?",
  speedo_info_subtitle:
    "स्पीडो ट्रॅफिक पोलिसांच्या अपडेट्स, पार्किंग डेटा आणि स्मार्ट नकाशा वापरून सोलापूरमधील रायडर्सना कमी ताणात मार्गदर्शन करते.",

  speedo_info_badge_realtime: "बाईक‑फ्रेंडली, रिअल‑टाइम जागरूक",

  speedo_info_how_title: "स्पीडो नेमकं काय करते?",
  speedo_info_how_text:
    "स्पीडो हे सोलापूरच्या रस्त्यांसाठी स्मार्ट सहाय्यक आहे. ट्रॅफिक पोलिसांनी तयार केलेल्या trafficUpdates, पार्किंग डेटा आणि नेहमी व्यस्त राहणाऱ्या मार्गांचे पॅटर्न हे सगळं स्पीडो एकत्र करून तुमच्यासाठी सुरक्षित आणि practical मार्ग सुचवते. अॅपमध्ये दिसणारे बाइक रिमिक्स आयकॉन हेच स्पीडोचं चिन्ह आहे – म्हणजेच अनुभव खास दोन‑चाकी आणि सिटी रायडर्ससाठी ट्यून केलेला आहे.",

  speedo_info_card_reports_title: "लाईव्ह trafficUpdates",
  speedo_info_card_reports_text:
    "जिथे जॅम, अपघात, डायव्हर्जन किंवा इव्हेंट दिसतो तिथे ट्रॅफिक पोलिस स्पीडो डॅशबोर्डवरून trafficUpdates तयार करू शकतात. हे अपडेट्स नकाशावर दिसतात, त्यामुळे रायडरला आधीच दुसरा पर्याय निवडता येतो.",

  speedo_info_card_hotspots_title: "नेहमी व्यस्त हॉटस्पॉट्स",
  speedo_info_card_hotspots_text:
    "सोलापूरमध्ये काही चौक आणि रस्ते असे आहेत जे रोजच भरलेले असतात. स्पीडो अशा ठिकाणांना hotspots म्हणून सेव्ह करते आणि ट्रॅफिक नकाशावर स्पीडोचे बाइक चिन्ह दाखवते, जरी त्या वेळेस नवीन अलर्ट नसेल तरी.",

  speedo_info_card_guidance_title: "मार्ग + पार्किंग मार्गदर्शन",
  speedo_info_card_guidance_text:
    "हॉटस्पॉट्ससोबतच स्पीडो जवळपासची पार्किंग ठिकाणंही दाखवते आणि ती public, private, mall आणि open अशा प्रकारात विभागते. त्यामुळे कोणता रस्ता घ्यायचा आणि शेवटी बाईक कुठे उभी करायची हे दोन्ही ठरवायला मदत होते.",

  speedo_info_data_title: "स्पीडोचा डेटा कुठून येतो?",
  speedo_info_data_text:
    "विश्वासू राहण्यासाठी स्पीडो फक्त random माहितीवर अवलंबून राहत नाही. ते अधिकृत ट्रॅफिक इनपुट्स, ओपन मॅप डेटा आणि सोलापूरच्या रस्त्यांवर दिसणारे पॅटर्न एकत्र वापरते.",

  speedo_info_data_item_police_title: "ट्रॅफिक पोलिस डॅशबोर्ड",
  speedo_info_data_item_police:
    "अधिकृत अधिकारी स्पीडो डॅशबोर्डवर लॉगिन करून trafficUpdates तयार किंवा बंद करू शकतात. हेच अपडेट्स अॅपमधील लाल हॉटस्पॉट मार्कर्सना शक्ती देतात.",

  speedo_info_data_item_parking_title: "मॅप स्रोतांमधील पार्किंग",
  speedo_info_data_item_parking:
    "स्पीडो पार्किंग ठिकाणांची माहिती ओपन मॅप स्रोतांमधून घेते आणि ती public, private, mall आणि open या प्रकारात वर्गीकृत करते. पार्किंग पेजवर सर्व योग्य पार्किंग डार्क‑ग्रीन मार्करने दाखवली जातात.",

  speedo_info_data_item_history_title: "इतिहासातील ट्रॅफिक पॅटर्न",
  speedo_info_data_item_history:
    "जे चौक किंवा कॉरिडॉर वारंवार भरलेले दिसतात, त्यांना स्पीडो इतिहासात busy route म्हणून नोंदवते. या माहितीवरून \"बहुतेक वेळा ट्रॅफिक\" असलेल्या भागांना हायलाइट केले जाते.",

  speedo_info_features_title: "स्पीडो तुमच्यासाठी काय करते?",
  speedo_info_features_traffic_title: "ट्रॅफिक हॉटस्पॉट्स पाहा",
  speedo_info_features_traffic_text:
    "ट्रॅफिक नकाशा उघडा आणि सोलापूरमधील व्यस्त चौक व रस्त्यांवर स्पीडोचे बाइक चिन्ह पाहा. हे चिन्ह live trafficUpdates किंवा नेहमी व्यस्त अशा ठिकाणांचे प्रतिनिधित्व करते.",

  speedo_info_features_parking_title: "पार्किंग लवकर शोधा",
  speedo_info_features_parking_text:
    "पार्किंग पेज वापरून आजूबाजूची डार्क‑ग्रीन पार्किंग मार्कर्स पाहा. public, private, mall किंवा open फिल्टर वापरून तुम्हाला योग्य पार्किंग पटकन मिळू शकते.",

  speedo_info_features_hotspots_title: "विश्वसनीय अपडेट्स वापरा",
  speedo_info_features_hotspots_text:
    "महत्त्वाची अपडेट्स ट्रॅफिक पोलिसांकडून येत असल्याने चुकीचे किंवा बनावट अलर्ट कमी आणि अचूक माहिती जास्त मिळते.",

  speedo_info_features_safety_title: "जास्त सुरक्षित, शांत राईड",
  speedo_info_features_safety_text:
    "कोणत्या भागात ट्रॅफिक जास्त असतो हे आधी माहित असल्यास, तुम्ही वेगळा मार्ग, योग्य टायमिंग आणि सुरक्षित लेन बदल सहज प्लॅन करू शकता.",

  speedo_info_solapur_title: "सोलापूर केंद्रित डिझाइन",
  speedo_info_solapur_text:
    "स्पीडोची सुरुवात सोलापूरसाठी झाली आहे – शहरातील चौक, बाजारपेठा आणि पुणे–सोलापूर, सोलापूर–विजापूरसारख्या हायवे मार्गांसह. काळानुसार जास्त हॉटस्पॉट्स, पोलिस इनपुट्स आणि पार्किंग पॉईंट्समुळे तुमच्या नकाशावरील बाइक रिमिक्स आयकॉन खरा स्थानिक गाईड बनेल.",
    hero_title: "राइड शेअर करा. ट्रॅफिक कमी करा. तुमचे शहर सुरक्षित करा.",
    hero_subtitle:
      "स्पीडो नागरिक, रायडर आणि ट्रॅफिक पोलिसांना जोडते, ट्रॅफिक कमी करते आणि पार्किंग व सुरक्षा सुधारते.",
    start_passenger: "प्रवासी म्हणून सुरू करा",
    start_rider: "रायडर म्हणून सुरू करा",
    police_login: "ट्रॅफिक पोलिस / महापालिका लॉगिन",
    helps_title: "स्पीडो तुमच्या शहराला कशी मदत करते",
    helps_smarter: "स्मार्ट राइड्स",
    helps_smarter_desc:
      "व्हेरिफाइड रायडर बुक करा, लाईव्ह लोकेशन पाहा आणि रूट कुटुंबाला शेअर करा.",
    helps_traffic: "ट्रॅफिक इंटेलिजन्स",
    helps_traffic_desc:
      "नागरिक आणि पोलिसांचे रिपोर्ट शहराचा ट्रॅफिक हीटमॅप तयार करतात.",
    helps_parking: "पार्किंग मार्गदर्शन",
    helps_parking_desc:
      "जवळचे पार्किंग, मोकळी जागा आणि खाजगी पार्किंग नकाशावरच शोधा.",
    helps_emergency: "इमर्जन्सी रेडी",
    helps_emergency_desc:
      "एका टॅपमध्ये इमर्जन्सी बटण थेट ट्रॅफिक पोलिसांशी जोडते.",
    snapshot_title: "लाईव्ह सिटी स्नॅपशॉट",
    snapshot_subtitle:
      "युजर आणि ट्रॅफिक पोलिसांकडून आलेल्या रिपोर्टवर आधारित ट्रॅफिक हॉटस्पॉट.",
    snapshot_hotspot_1: "शिवाजी चौक – जास्त",
    snapshot_hotspot_2: "स्टेशन रोड – मध्यम",
    snapshot_hotspot_3: "मार्केट सर्कल – कमी",
    snapshot_map_title: "शहर ट्रॅफिक आणि पार्किंग प्रीव्ह्यू",
    safety_title: "सेफ्टी सर्वात आधी",
    safety_point_1:
      "ट्रॅफिक पोलिसांनी दस्तऐवज तपासून व्हेरिफाइड रायडर.",
    safety_point_2: "प्रत्येक राइडमध्ये एक टॅप इमर्जन्सी बटण.",
    safety_point_3: "स्पीडो साठी वेगळी ट्रॅफिक पोलिस लाईन.",
    safety_preview: "इमर्जन्सी स्क्रीन प्रीव्ह्यू",
    safety_current_ride: "सध्याची राइड: शिवाजी चौक → स्टेशन रोड",
    safety_button: "ट्रॅफिक पोलिसांना इमर्जन्सी कॉल",
    how_title: "ही सेवा कशी चालते",
    how_passengers_title: "प्रवाशांसाठी",
    how_passengers_1: "तुमच्या रूटवर व्हेरिफाइड राइड निवडा.",
    how_passengers_2: "राइड लाईव्ह नकाशावर ट्रॅक करा.",
    how_passengers_3: "अनुभव रेट करा आणि रिवॉर्ड मिळवा.",
    how_riders_title: "रायडरसाठी",
    how_riders_1: "तुमचा रूट आणि वेळ टाकून राइड तयार करा.",
    how_riders_2: "मॅच झालेले प्रवासी घ्या आणि राइड सुरू करा.",
    how_riders_3: "ट्रॅफिक कमी करण्यात मदत करून रिवॉर्ड मिळवा.",
    stats_title: "स्पीडोचा परिणाम",
    stats_users: "जॉईन झालेले युजर्स",
    stats_rides: "पूर्ण झालेल्या राइड्स",
    stats_carbon: "अंदाजे कमी झालेले कार्बन",
    stats_fuel: "वाचलेले इंधन",
    stats_completed_rides: "पूर्ण झालेल्या ट्रिप्स",
    stats_crowd_reports: "पडताळलेले नागरिक रिपोर्ट",
    stats_note:
      "जसे जसे जास्त लोक राइड पूर्ण करतात, हे आकडे बदलत जातील.",
    rewards_title: "जास्त राइड, जास्त रिवॉर्ड",
    rewards_subtitle:
      "राइड पूर्ण करा आणि गिफ्ट, डिस्काऊंट आणि बॅजेस मिळवा.",
    rewards_label: "तुमचा पुढचा रिवॉर्ड",
    rewards_progress: "तुमच्या पुढच्या गिफ्टसाठी 3 / 10 राइड पूर्ण.",
    roles_title: "ट्रॅफिक पोलिस आणि शहर प्रशासनासाठी",
    roles_panel_title: "ट्रॅफिक कंट्रोल पॅनेल",
    roles_panel_text:
      "लाईव्ह रिपोर्ट, रायडर व्हेरिफिकेशन आणि कोंडीची पॅटर्न एका ठिकाणी.",
    roles_panel_button: "ट्रॅफिक डॅशबोर्ड उघडा",
    roles_city_title: "सिटी अॅनॅलिटिक्स",
    roles_city_text:
      "हीटमॅप, टाइम ट्रेंड आणि पार्किंग प्रेशर झोन पाहून चांगले निर्णय घ्या.",
    footer_tagline: "स्मार्ट, सुरक्षित सिटी राइड्स आणि ट्रॅफिक कंट्रोल.",
    footer_privacy: "प्रायव्हसी",
    footer_terms: "नियम",
    footer_made_in: "सोलापूरमध्ये तयार केलेले, भारतीय शहरांसाठी.",
     nav_home: "होम",
    nav_how_it_works: "कसे काम करते",
    nav_traffic_map: "ट्रॅफिक नकाशा",
    nav_parking: "पार्किंग",
    nav_speedo_stats: "स्पीडो स्टॅट्स",
    nav_roadside: "रस्त्यावरील मदत",
    nav_contact: "संपर्क",
    nav_traffic_police: "ट्रॅफिक पोलिस / महापालिका",
    nav_login: "लॉगिन",
    nav_signup: "साइन अप",
    // inside translations.mr
pass_title: "सोलापूरमध्ये राइड शोधा",
pass_subtitle:
  "तुमचा रूट निवडा, विश्वासू स्थानिक रायडर पाहा आणि सुरक्षित बाईक राइड रिक्वेस्ट करा.",

pass_accepted_badge: "राइड स्वीकारली आहे:",
pass_label_contact: "संपर्क",
pass_label_vehicle_no: "वाहन क्रमांक",
pass_label_charge: "चार्ज",
pass_value_no_phone: "मोबाइल नाही",
pass_value_not_provided: "दिलेला नाही",
pass_confirm_vehicle_text:
  "हा वाहन क्रमांक प्रत्यक्ष आलेल्या वाहनाशी जुळतो हे मी पुष्टी करतो.",

pass_controls_title: "राइड कंट्रोल्स",
pass_controls_hint: "कंट्रोल वापरण्यासाठी वाहन पुष्टी करा",
pass_btn_in_progress: "राइड सुरू आहे",
pass_btn_start: "राइड सुरू करा",
pass_btn_end: "राइड समाप्त करा",
pass_btn_emergency: "इमर्जन्सी (100 वर कॉल करा)",

pass_pending_title:
  "तुमची रिक्वेस्ट रायडरने स्वीकारण्याची वाट पाहत आहे",
pass_pending_sub:
  "तुमची रिक्वेस्ट जवळच्या रायडर्सना पाठवली आहे. कोणी स्वीकारताच आम्ही इथे अपडेट करू.",

pass_form_title: "रूट शोधा",
pass_form_help:
  "पिकअप आणि ड्रॉपसाठी प्रसिद्ध लँडमार्क निवडा आणि जवळच्या मॅचिंग राइड्स पहा.",
pass_pickup_label: "पिकअप",
pass_pickup_placeholder: "पिकअप",
pass_drop_label: "ड्रॉप",
pass_drop_placeholder: "ड्रॉप पॉईंट",
pass_time_label: "प्राधान्य वेळ",
pass_search_button: "रूट शोधा",

pass_routes_title: "उपलब्ध रूट्स",
pass_routes_subtitle:
  "तुमच्या रूटवर जाणारे रायडर्स पाहा आणि एका टॅपमध्ये सीट रिक्वेस्ट करा.",
pass_routes_empty:
  "आत्तापर्यंत कोणतेही रूट सापडले नाहीत. पिकअप, ड्रॉप किंवा वेळ बदला आणि पुन्हा प्रयत्न करा.",

pass_rider_label: "रायडर",
pass_rating_none: "अजून रेटिंग नाही",
pass_meta_vehicle: "वाहन क्रमांक",
pass_meta_seats: "सीट्स",
pass_meta_charge: "चार्ज",
pass_value_not_set: "सेट केलेले नाही",
pass_request_button: "सीट रिक्वेस्ट करा",

pass_rating_title: "तुमच्या रायडरला रेट करा",
pass_rating_rider_label: "रायडर:",
pass_rating_field_label: "रेटिंग (1–5)",
pass_rating_submit: "रेटिंग सबमिट करा",
pass_rating_cancel: "रद्द करा",

pass_toast_fill_fields:
  "कृपया पिकअप, ड्रॉप आणि वेळ भरा.",
pass_toast_no_routes:
  "या निवडीसाठी कोणतेही रूट सापडले नाहीत.",
pass_toast_search_error:
  "रूट शोधताना त्रुटी आली. पुन्हा प्रयत्न करा.",
pass_toast_login: "सीट रिक्वेस्ट करण्यापूर्वी लॉगिन करा.",
pass_toast_request_sent: "रिक्वेस्ट रायडरला पाठवली आहे.",
pass_toast_request_error:
  "रिक्वेस्ट पाठवताना त्रुटी आली. पुन्हा प्रयत्न करा.",
pass_toast_confirm_vehicle:
  "कृपया आधी वाहन क्रमांक पुष्टी करा.",
pass_toast_ride_started: "राइड सुरू झाली.",
pass_toast_start_first: "कृपया आधी राइड सुरू करा.",
pass_toast_rider_missing: "रायडर माहिती उपलब्ध नाही.",
pass_toast_rating_invalid:
  "कृपया 1 ते 5 मधील रेटिंग निवडा.",
pass_toast_rating_thanks:
  "रायडरला रेट केल्याबद्दल धन्यवाद.",
pass_toast_rating_error:
  "रेटिंग सेव्ह करताना त्रुटी आली. पुन्हा प्रयत्न करा.",
  // translations.mr
rider_title: "तुमचा रूट प्रवाशांसोबत शेअर करा",
rider_subtitle:
  "राइड तयार करा, वेळेची विंडो आणि सीट्स सेट करा आणि तुमच्या रोजच्या रूटवर मॅच होणारे प्रवासी घ्या.",

rider_verification_title: "रायडर व्हेरिफिकेशन स्टेटस",
rider_verification_text:
  "साइनअपच्या वेळी अपलोड केलेल्या परवान्याच्या आधारे ट्रॅफिक पोलिस रायडर खाते व्हेरिफाय करतात. व्हेरिफाइड रायडर मार्ग तयार करू शकतात आणि त्यांना जास्त व्हिजिबिलिटी व विश्वास मिळतो.",

rider_status_none: "सबमिट केलेले नाही",
rider_status_pending: "तपासणीमध्ये",
rider_status_verified: "व्हेरिफाइड रायडर",
rider_status_rejected: "रिजेक्ट – डॉक्युमेंट अपडेट करा",

rider_traffic_label: "नवीनतम ट्रॅफिक अपडेट",
rider_form_title: "नवी राइड तयार करा",
rider_form_help:
  "नेहमीचा पिकअप आणि ड्रॉप पॉईंट निवडा, वेळेची विंडो सेट करा आणि किती सीट्स द्यायच्या ते ठरवा.",

rider_pickup_label: "पिकअप",
rider_pickup_placeholder: "पिकअप पॉईंट निवडा",
rider_drop_label: "ड्रॉप",
rider_drop_placeholder: "ड्रॉप पॉईंट निवडा",
rider_start_time_label: "सुरुवातीची वेळ (पासून)",
rider_end_time_label: "शेवटची वेळ (पर्यंत)",
rider_seats_label: "उपलब्ध सीट्स",
rider_charge_label: "प्रति सीट चार्ज (₹)",
rider_create_button: "रूट तयार करा",

rider_requests_title: "येणाऱ्या राइड रिक्वेस्ट्स",
rider_requests_subtitle:
  "तुमच्या रूटशी मॅच होणारे प्रवासी सीट रिक्वेस्ट करू शकतात. शक्य आणि सुरक्षित अशाच रिक्वेस्ट स्वीकारा.",
rider_requests_empty:
  "आत्तापर्यंत कोणतीही रिक्वेस्ट नाही. प्रवासी तुमचा रूट शोधतील तेव्हा रिक्वेस्ट इथे दिसतील.",

rider_request_passenger_id: "प्रवासी आयडी:",
rider_request_route_id: "रूट आयडी:",
rider_request_accept: "स्वीकारा",
rider_request_reject: "नाकाराः",

rider_toast_login:
  "रूट तयार करण्यासाठी कृपया रायडर म्हणून लॉगिन करा.",
rider_toast_fill_fields:
  "कृपया पिकअप, ड्रॉप, सुरुवात आणि शेवटची वेळ भरा.",
rider_toast_charge_invalid:
  "कृपया प्रति सीट योग्य चार्ज भरा.",
rider_toast_time_not_allowed:
  "राइड फक्त सकाळी 6 ते रात्री 10 दरम्यानच परवानगी आहे.",
rider_toast_created: "रूट यशस्वीरित्या तयार झाला.",
rider_toast_create_error:
  "रूट तयार करताना त्रुटी आली. पुन्हा प्रयत्न करा.",
rider_toast_accept:
  "रिक्वेस्ट स्वीकारली. प्रवाशाला तुमची माहिती दिसेल.",
rider_toast_accept_error:
  "रिक्वेस्ट स्वीकारताना त्रुटी आली. पुन्हा प्रयत्न करा.",
rider_toast_reject: "रिक्वेस्ट नाकारली.",
rider_toast_reject_error:
  "रिक्वेस्ट नाकारताना त्रुटी आली. पुन्हा प्रयत्न करा.",
  // translations.mr
police_login_title: "ट्रॅफिक पोलिस प्रवेश",
police_login_subtitle:
  "सोलापूर ट्रॅफिक पोलिसांसाठी सुरक्षित पॅनेल, जेथून स्पीडो रायडर आणि प्रवाशांना लाईव्ह सूचना जाता.",
police_login_id_label: "पोलिस आयडी",
police_login_id_placeholder: "अधिकृत आयडी टाका",
police_login_password_label: "पासवर्ड",
police_login_password_placeholder: "पासवर्ड टाका",
police_login_button: "पोलिस म्हणून लॉगिन",
police_login_note:
  "हे पॅनेल फक्त अधिकृत अधिकाऱ्यांसाठी आहे. सर्व अ‍ॅक्शन टाइमस्टॅम्पसह लॉग केल्या जातात.",

police_panel_title: "ट्रॅफिक पोलिस पॅनेल",
police_panel_subtitle:
  "थोड्या वेळासाठी लागू राहणाऱ्या ट्रॅफिक अलर्ट्स पब्लिश करा, जे स्पीडो अ‍ॅपमध्ये लगेच दिसतात.",

police_hotspot_label: "ट्रॅफिक हॉटस्पॉट",
police_hotspot_placeholder: "हॉटस्पॉट / क्षेत्र निवडा",

police_reason_label: "ट्रॅफिकचे कारण",
police_reason_placeholder: "कारण निवडा",
police_reason_accident: "अपघात",
police_reason_vehicle_jam: "वाहनांची कोंडी",
police_reason_roadwork: "रस्त्याचे काम / दुरुस्ती",
police_reason_public_function: "जत्रा / फंक्शन / मोर्चा",
police_reason_weather_disaster: "हवामान / आपत्ती",
police_reason_checkpoint: "पोलिस नाकाबंदी",
police_reason_other: "इतर",

police_msg_label: "ट्रॅफिक अपडेट मेसेज",
police_msg_placeholder:
  "उदा.: सातारस्ता आणि मार्केट यार्ड परिसरात जाम. रात्री ९ पर्यंत हॉटगी रोड वापरा.",

police_duration_label: "किती वेळ (मिनिटे)",
police_post_button: "ट्रॅफिक अपडेट पोस्ट करा",

police_preview_title: "रायडरला हे कसे दिसेल",
police_preview_text:
  "तुमचा अलर्ट निवडलेल्या वेळेत स्पीडो अ‍ॅपमध्ये सोलापूरमधील सर्व युजर्सना लाईव्ह बॅनर म्हणून दिसतो.",
police_preview_point_1:
  "जाम, अपघात किंवा ब्लॉकेड टाळण्यासाठी रूट बदलायला मदत होते.",
police_preview_point_2:
  "प्रवासी आणि रायडर दोघांनाही रिअल टाइममध्ये दिसते.",
police_preview_point_3:
  "तुम्ही सेट केलेल्या वेळेनंतर ऑटोमॅटिक बंद होते.",
police_preview_tip:
  "टीप: मेसेज छोटा, स्पष्ट ठेवा आणि मुख्य चौक व वेळा नक्की लिहा.",

police_toast_login_ok: "ट्रॅफिक पोलिस म्हणून लॉगिन झाले.",
police_toast_login_fail: "चुकीचे पोलिस क्रेडेन्शियल.",
police_toast_msg_required: "कृपया ट्रॅफिक अपडेट मेसेज टाका.",
police_toast_duration_invalid:
  "कृपया मिनिटांमध्ये योग्य वेळ टाका.",
police_toast_hotspot_required:
  "कृपया ट्रॅफिक हॉटस्पॉट निवडा.",
police_toast_reason_required:
  "कृपया ट्रॅफिकचे कारण निवडा.",
police_toast_update_ok: "ट्रॅफिक अपडेट पोस्ट झाले.",
police_toast_update_error:
  "अपडेट पोस्ट करताना त्रुटी आली. पुन्हा प्रयत्न करा.",
  // roadside assistance
  roadside_title: "जवळील दुरुस्ती आणि टोइंग",
  roadside_subtitle:
    "वाहन खराब झाले? जवळचा मेकॅनिक किंवा टोइंग सेवा निवडा, एका छोट्या संदेशात समस्या समजा आणि एका टॅपमध्ये संपर्क साधा.",
  roadside_emergency_note:
    "अपघात किंवा इजाझाठी लगेच ११२ वर कॉल करा. स्पीडो तुम्हाला जवळच्या दुरुस्ती आणि टोइंग सेवांपर्यंत पोहोचवतो — आपत्कालीन सेवांची जागा घेत नाही.",
  roadside_demo_note:
    "लाइव्ह सेवा माहिती उपलब्ध नसल्याने नमुना संपर्क दाखवले आहेत. Firebase कॉन्फिगर केल्यावर अधिकारी खरे सेवा जोडू शकतात.",
  roadside_step_help_title: "१. तुमची आपत्कालीन परिस्थिती समजा",
  roadside_step_pick_title: "२. जवळची सेवा निवडा",
  roadside_field_place: "तुम्ही कुठे अडकला आहात?",
  roadside_field_place_placeholder: "ठिकाण निवडा",
  roadside_field_issue: "काय झाले?",
  roadside_field_issue_placeholder: "समस्या निवडा",
  roadside_field_vehicle: "तुमचे वाहन",
  roadside_field_note: "अतिरिक्त तपशील (ऐच्छिक)",
  roadside_field_note_placeholder: "उदा. फ्लायओव्हरजवळ, मागचे चाक फिरत नाही",
  roadside_empty: "अजून कोणतीही दुरुस्ती किंवा टोइंग सेवा जोडलेली नाही. अधिकारी याच पानावरून जोडू शकतात.",
  roadside_live: "आता उपलब्ध",
  roadside_away: "सध्या दूर",
  roadside_choose: "निवडा",
  roadside_choose_other: "दुसरी सेवा निवडा",
  roadside_contact_title: "३. {{name}} शी संपर्क",
  roadside_explain_hint:
    "मेकॅनिक येण्यापूर्वी तुमची समस्या समजाव्यासाठी हा छोटा संदेश वाचा किंवा पाठवा.",
  roadside_call: "आता कॉल करा",
  roadside_whatsapp: "WhatsApp वर पाठवा",
  roadside_copy: "संदेश कॉपी करा",
  roadside_copy_ok: "संदेश कॉपी झाला. SMS किंवा WhatsApp मध्ये पेस्ट करा.",
  roadside_copy_fail: "कॉपी होऊ शकले नाही. मजकूर निवडून कॉपी करा.",
  roadside_logged_ok: "विनंती नोंदवली गेली आहे जेणेकरून पोलीस ब्रेकडाउन पॅटर्न पाहू शकतील.",
  roadside_logged_fail: "विनंती नोंदवता आली नाही, पण संपर्क पर्याय चालू राहतील.",
  roadside_mark_handled: "पूर्ण झाले खूण करा",
  roadside_handled_ok: "विनंती पूर्ण झाली. लूप बंद केल्याबद्दल धन्यवाद.",
  roadside_handled_fail: "विनंती अपडेट करता आली नाही.",
  roadside_status_open: "विनंती नोंदवली — चालू",
  roadside_status_resolved: "विनंती पूर्ण",
  roadside_signin_note: "ट्रॅक करण्यायोग्य विनंती नोंदवण्यासाठी साइन इन करा — कॉल आणि WhatsApp खात्याशिवाय चालतात.",
  roadside_signin_action: "साइन इन",
  roadside_error_place_required: "आधी तुम्ही कुठे अडकला आहात ते निवडा.",
  roadside_error_issue_required: "आधी काय घडले ते निवडा.",
  roadside_message_line_1: "वाहन आपत्कालीन: {{vehicle}} — {{issue}}",
  roadside_message_line_location: "ठिकाण: {{place}}",
  roadside_message_line_note: "तपशील: {{note}}",
  roadside_message_line_via: "Speedo द्वारे पाठवले. या ठिकाणी मदत पाठवा.",
  roadside_issue_flat_tyre: "टायर पंचर",
  roadside_issue_battery: "बॅटरी दमली",
  roadside_issue_fuel: "इंधन संपले",
  roadside_issue_engine: "इंजिन खराब",
  roadside_issue_brakes: "ब्रेक खराब",
  roadside_issue_accident: "अपघात",
  roadside_issue_towing: "टोइंग लागते",
  roadside_issue_other: "अन्य",
  roadside_vehicle_bike: "दुचाकी",
  roadside_vehicle_car: "चारचाकी",
  roadside_vehicle_auto: "ऑटो",
  roadside_vehicle_other: "अन्य",
  roadside_service_repair: "दुरुस्ती",
  roadside_service_towing: "टोइंग",
  roadside_service_tyre: "टायर",
  roadside_service_battery: "बॅटरी",
  roadside_service_fuel: "इंधन",
  roadside_service_other: "अन्य",
  roadside_admin_title: "सेवा डिरेक्टरी व्यवस्थापन",
  roadside_admin_note:
    "पोलीस आणि अ‍ॅडमिन पडताळलेल्या दुरुस्ती व टोइंग सेवा जोडतात आणि उपलब्धता बदलतात.",
  roadside_admin_field_name: "सेवेचे नाव",
  roadside_admin_name_placeholder: "उदा. साई ऑटो वर्क्स",
  roadside_admin_field_phone: "फोन (फक्त आकडे)",
  roadside_admin_field_services: "दिल्या जाणाऱ्या सेवा",
  roadside_admin_field_note: "टिप्पणी (ऐच्छिक)",
  roadside_admin_note_placeholder: "उदा. रात्री १० पर्यंत खुले",
  roadside_admin_add: "सेवा जोडा",
  roadside_admin_added: "सेवा शहर डिरेक्टरीमध्ये जोडली.",
  roadside_admin_error: "सेवा जोडता आली नाही. फील्ड तपासून पुन्हा प्रयत्न करा.",
  roadside_admin_error_name: "सेवेचे नाव टाका.",
  roadside_admin_error_phone: "योग्य फोन नंबर टाका (१० ते १५ आकडे).",
  roadside_admin_error_place: "सेवेचे ठिकाण निवडा.",
  roadside_admin_error_services: "किमान एक सेवा प्रकार निवडा.",
  roadside_admin_availability: "उपलब्धता",
  roadside_admin_set_live: "उपलब्ध करा",
  roadside_admin_set_away: "दूर खूण करा",
  roadside_admin_update_ok: "उपलब्धता अपडेट झाली.",
  roadside_admin_update_fail: "उपलब्धता अपडेट करता आली नाही.",
  emergency_roadside_link: "वाहन खराब? जवळील दुरुस्ती व टोइंग पहा →",

  // community traffic reports
  crowd_section_title: "नागरिकांचे ट्रॅफिक रिपोर्ट",
  crowd_section_subtitle:
    "जाम किंवा अडचण दिसली? एका टॅपमध्ये रिपोर्ट करा. रहदारी पोलीस प्रत्येक रिपोर्ट तपासल्यानंतरच तो सार्वजनिक अलर्ट आणि AI अंदाजांवर प्रभाव टाकतो.",
  crowd_privacy_note:
    "रिपोर्टमध्ये फक्त ठिकाण, प्रकार आणि तुमची टिप्पणी असते — लोकेशन ट्रॅकिंग किंवा वैयक्तिक माहिती प्रकाशित होत नाही.",
  crowd_signin_note: "ट्रॅफिक रिपोर्ट करण्यासाठी आणि पडताळलेले रिपोर्ट पाहण्यासाठी साइन इन करा.",
  crowd_signin_action: "साइन इन",
  crowd_field_place: "कुठे आढळून आले?",
  crowd_field_place_placeholder: "ठिकाण निवडा",
  crowd_field_kind: "काय घडत आहे?",
  crowd_field_kind_placeholder: "प्रकार निवडा",
  crowd_field_severity: "किती गंभीर आहे?",
  crowd_field_severity_placeholder: "गंभीरता निवडा",
  crowd_field_note: "थोडक्यात टिप्पणी जोडा (ऐच्छिक)",
  crowd_field_note_placeholder: "उदा. एका बाजूला पाणी साचले आहे, बसेस वळवल्या आहेत",
  crowd_field_duration: "किती वेळ राहू शकते? (मिनिटे)",
  crowd_kind_jam: "वाहतूक जाम",
  crowd_kind_construction: "रस्त्यावरील कामे",
  crowd_kind_event: "कार्यक्रम किंवा गर्दी",
  crowd_kind_hazard: "धोका किंवा अडथळा",
  crowd_kind_other: "अन्य",
  crowd_severity_low: "कमी",
  crowd_severity_medium: "मध्यम",
  crowd_severity_high: "जास्त",
  crowd_status_pending: "तपासणी प्रलंबित",
  crowd_status_verified: "पडताळले",
  crowd_status_rejected: "निश्चित नाही",
  crowd_submit: "रिपोर्ट पाठवा",
  crowd_submitting: "पाठवत आहे…",
  crowd_success_toast: "रिपोर्ट पाठवला. रहदारी पोलीस लवकरच पडताळणी करतील.",
  crowd_error_toast: "रिपोर्ट पाठवता आला नाही. पुन्हा प्रयत्न करा.",
  crowd_error_place_required: "ठिकाण निवडा.",
  crowd_error_kind_required: "काय घडत आहे ते निवडा.",
  crowd_error_severity_required: "गंभीरता निवडा.",
  crowd_error_duration_invalid: "१५ ते ३६० मिनिटांची वेळ टाका.",
  crowd_error_note_long: "टिप्पणी २०० अक्षरांच्या आत ठेवा.",
  crowd_list_title: "पडताळलेले नागरिक रिपोर्ट",
  crowd_list_empty: "सध्या कोणतेही पडताळलेले रिपोर्ट नाहीत.",
  crowd_list_error: "सध्या नागरिक रिपोर्ट उपलब्ध नाहीत.",
  crowd_expires_note: "आपोआप काढले जाईल",
  crowd_police_title: "नागरिक रिपोर्ट क्यू",
  crowd_police_subtitle:
    "खरे रिपोर्ट पडताळा किंवा चुकीचे नाकारा. पडताळलेले रिपोर्ट अलर्ट आणि AI अंदाजांना पोहोचतात.",
  crowd_police_empty: "तपासणीसाठी कोणतेही रिपोर्ट नाही.",
  crowd_police_error: "सध्या रिपोर्ट क्यू उपलब्ध नाही.",
  crowd_police_verify: "पडताळा",
  crowd_police_reject: "नाकारा",
  crowd_police_verified_toast: "रिपोर्ट पडताळला आणि शहर फीडमध्ये प्रकाशित झाला.",
  crowd_police_rejected_toast: "रिपोर्ट नाकारला.",
  crowd_police_action_error: "रिपोर्ट अपडेट करता आले नाही. पुन्हा प्रयत्न करा.",




  },

  hi: {
     speedo_info_chip_beta: "सोलापुर ट्रैफिक और पार्किंग सहायक",
  speedo_info_title: "स्पीडो कैसे काम करता है?",
  speedo_info_subtitle:
    "स्पीडो ट्रैफिक पुलिस के अपडेट, असली पार्किंग डेटा और स्मार्ट मैप का उपयोग करके सोलापुर के राइडर्स को कम परेशानी वाला रास्ता बताता है।",

  speedo_info_badge_realtime: "बाइक‑फ्रेंडली, रियल‑टाइम अवेयर",

  speedo_info_how_title: "स्पीडो वास्तव में क्या करता है?",
  stats_traffic_title: "इस महीने के टॉप ट्रैफिक हॉटस्पॉट",
stats_traffic_subtitle:
  "स्पीडो पर जिन चौराहों के लिए सबसे ज़्यादा ट्रैफिक अलर्ट दर्ज हुए, वे यहाँ दिखाए गए हैं।",
stats_traffic_bar_label: "ट्रैफिक अलर्ट",
stats_incidents_suffix: "अलर्ट",
stats_traffic_empty: "इस महीने के लिए अभी कोई ट्रैफिक अलर्ट दर्ज नहीं हुआ है।",

stats_loading: "डेटा लोड हो रहा है...",

impact_title: "आपके शहर में स्पीडो का प्रभाव",
impact_subtitle:
  "हर साझा की गई राइड ट्रैफिक, प्रदूषण और ईंधन की बर्बादी को थोड़ा कम करती है.",
impact_note:
  "ये अनुमानित आँकड़े हैं, राइड की संख्या और प्रति राइड औसत बचत पर आधारित.",

  speedo_info_how_text:
    "स्पीडो सोलापुर की सड़कों के लिए स्मार्ट असिस्टेंट है। ट्रैफिक पुलिस द्वारा बनाए गए trafficUpdates, पार्किंग डेटा और हमेशा भीड़‑भाड़ वाले रूट पैटर्न को मिलाकर स्पीडो आपके लिए सुरक्षित और practically सही मार्ग चुनने में मदद करता है। ऐप में जो बाइक remix आइकन दिखता है वही स्पीडो का सिंबल है – यह याद दिलाता है कि पूरा अनुभव खास तौर पर दो‑पहिया और सिटी राइडर्स के लिए ट्यून किया गया है।",

  speedo_info_card_reports_title: "लाइव trafficUpdates",
  speedo_info_card_reports_text:
    "जहां जाम, दुर्घटना, डाइवर्जन या कोई इवेंट होता है, वहां ट्रैफिक पुलिस स्पीडो डैशबोर्ड से trafficUpdates बना सकती है। ये अपडेट मैप पर दिखते हैं, ताकि राइडर पहले से ही दूसरा रास्ता चुन सके और अचानक ब्लॉक में न फंसें।",

  speedo_info_card_hotspots_title: "हमेशा व्यस्त हॉटस्पॉट्स",
  speedo_info_card_hotspots_text:
    "सोलापुर के कुछ चौराहे और रूट ऐसे हैं जो लगभग रोज़ ही भरे रहते हैं। स्पीडो इन जगहों को hotspots के रूप में सेव करता है और ट्रैफिक मैप पर स्पीडो के बाइक सिंबल के साथ दिखाता है, भले ही उस समय कोई नया अलर्ट न हो।",

  speedo_info_card_guidance_title: "रूट + पार्किंग गाइडेंस",
  speedo_info_card_guidance_text:
    "हॉटस्पॉट्स के साथ‑साथ स्पीडो आसपास की पार्किंग लोकेशन्स भी दिखाता है और उन्हें public, private, mall और open में divide करता है। इससे आप सिर्फ रास्ता ही नहीं, बल्कि वहां पहुँचने के बाद बाइक कहाँ पार्क होगी, यह भी पहले से सोच सकते हैं।",

  speedo_info_data_title: "स्पीडो का डेटा कहाँ से आता है?",
  speedo_info_data_text:
    "विश्वास बनाए रखने के लिए स्पीडो सिर्फ random रिपोर्ट्स पर निर्भर नहीं रहता। यह अधिकृत ट्रैफिक इनपुट्स, ओपन मैप डेटा और सोलापुर की सड़कों पर देखे गए पॅटर्न को मिलाकर काम करता है।",

  speedo_info_data_item_police_title: "ट्रैफिक पुलिस डैशबोर्ड",
  speedo_info_data_item_police:
    "अधिकृत अधिकारी स्पीडो डैशबोर्ड में लॉगिन करके trafficUpdates बना या बंद कर सकते हैं। यही अपडेट्स ऐप में दिखने वाले लाल हॉटस्पॉट मार्कर्स को चलाते हैं।",

  speedo_info_data_item_parking_title: "मैप स्रोतों से पार्किंग",
  speedo_info_data_item_parking:
    "स्पीडो पार्किंग लोकेशन्स को ओपन मैप स्रोतों से लाता है और उन्हें public, private, mall और open कैटेगरी में बाँटता है। पार्किंग पेज पर सभी वैध पार्किंग डार्क‑ग्रीन मार्कर से दिखाई देती हैं ताकि बाइक राइडर्स जल्दी ऑप्शन चुन सकें।",

  speedo_info_data_item_history_title: "ऐतिहासिक ट्रैफिक पैटर्न",
  speedo_info_data_item_history:
    "जो चौराहे या कॉरिडोर बार‑बार जाम होते दिखते हैं, उन्हें स्पीडो इतिहास में busy route की तरह स्टोर करता है। इन्हीं पैटर्न के आधार पर \"अधिकतर समय ट्रैफिक\" वाले क्षेत्रों को हाइलाइट किया जाता है।",

  speedo_info_features_title: "स्पीडो आपके लिए क्या करता है?",
  speedo_info_features_traffic_title: "ट्रैफिक हॉटस्पॉट देखें",
  speedo_info_features_traffic_text:
    "ट्रैफिक मैप खोलें और सोलापुर के भीड़‑भाड़ वाले चौराहों और रूट्स पर स्पीडो का बाइक सिंबल देखें। ये सिंबल या तो लाइव trafficUpdates या हमेशा व्यस्त रहने वाले क्षेत्रों को दर्शाते हैं।",

  speedo_info_features_parking_title: "पार्किंग जल्दी ढूँढें",
  speedo_info_features_parking_text:
    "पार्किंग पेज इस्तेमाल करके आसपास के डार्क‑ग्रीन पार्किंग मार्कर्स देखें। public, private, mall या open फिल्टर से आप अपनी बाइक के लिए सही पार्किंग जल्दी चुन सकते हैं।",

  speedo_info_features_hotspots_title: "विश्वसनीय अपडेट्स पर भरोसा",
  speedo_info_features_hotspots_text:
    "क्योंकि सबसे महत्वपूर्ण अपडेट्स ट्रैफिक पुलिस से आते हैं, आपको कम फर्जी अलर्ट और ज़्यादा भरोसेमंद जानकारी मिलती है — जैसे डायवर्जन, ब्लॉक और हेवी ट्रैफिक क्षेत्र।",

  speedo_info_features_safety_title: "ज़्यादा सुरक्षित, आरामदायक राइड",
  speedo_info_features_safety_text:
    "जब आपको पहले से पता होता है कि कहाँ ट्रैफिक बनता है, तब आप बेहतर टाइमिंग, सुरक्षित लेन बदलना और अधिक शांत रूट आसानी से प्लान कर सकते हैं।",

  speedo_info_solapur_title: "सोलापुर को ध्यान में रखकर बनाया गया",
  speedo_info_solapur_text:
    "स्पीडो सबसे पहले सोलापुर के लिए बनाया गया है – शहर के चौराहों, मार्केट एरिया और पुणे–सोलापुर, सोलापुर–विजयपुर जैसे हाइवे कॉरिडोर सहित। समय के साथ और ज़्यादा हॉटस्पॉट्स, पुलिस इनपुट्स और पार्किंग पॉइंट्स जुड़ते रहेंगे, ताकि आपके मैप पर दिखने वाला बाइक remix आइकन रोज़मर्रा की राइड के लिए सच्चा लोकल गाइड बन सके।",
   hero_title: "राइड शेयर करें। ट्रैफ़िक कम करें। अपने शहर को सुरक्षित बनाएं।",
  hero_subtitle:
    "स्पीडो नागरिकों, राइडर्स और ट्रैफिक पुलिस को जोड़ता है ताकि जाम कम हो, पार्किंग बेहतर हो और आपकी सिटी राइड्स सुरक्षित रहें।",
  start_passenger: "यात्री के रूप में शुरू करें",
  start_rider: "राइडर के रूप में शुरू करें",
  police_login: "ट्रैफिक पुलिस / एसएमसी लॉगिन",

  // How Speedo helps
  helps_title: "स्पीडो आपके शहर की कैसे मदद करता है",
  helps_smarter: "स्मार्ट राइड्स",
  helps_smarter_desc:
    "वेरिफाइड राइडर्स बुक करें, लाइव लोकेशन ट्रैक करें और अपना रूट परिवार के साथ शेयर करें।",
  helps_traffic: "ट्रैफिक इंटेलिजेंस",
  helps_traffic_desc:
    "यूजर्स और पुलिस से मिलने वाली रिपोर्ट शहर‑स्तरीय ट्रैफिक हीटमैप में बदल जाती हैं।",
  helps_parking: "पार्किंग गाइडेंस",
  helps_parking_desc:
    "नज़दीकी पार्किंग, खाली जगहें और प्राइवेट पार्किंग सीधे मैप पर देखें।",
  helps_emergency: "इमरजेंसी रेडी",
  helps_emergency_desc:
    "एक टैप इमरजेंसी बटन आपको सीधे ट्रैफिक पुलिस लाइन से जोड़ता है।",

  // Snapshot
  snapshot_title: "लाइव सिटी स्नैपशॉट",
  snapshot_subtitle:
    "यूजर्स और ट्रैफिक पुलिस की लाइव रिपोर्ट के आधार पर सबसे ज़्यादा जाम वाले हॉटस्पॉट।",
  snapshot_hotspot_1: "शिवाजी चौक – ज़्यादा",
  snapshot_hotspot_2: "स्टेशन रोड – मध्यम",
  snapshot_hotspot_3: "मार्केट सर्कल – कम",
  snapshot_map_title: "शहर का ट्रैफिक और पार्किंग प्रीव्यू",

  // Safety strip
  safety_title: "सबसे पहले सुरक्षा",
  safety_point_1:
    "ट्रैफिक पुलिस द्वारा दस्तावेज़ चेक किए गए वेरिफाइड राइडर्स।",
  safety_point_2: "राइड के दौरान एक‑टैप इमरजेंसी बटन।",
  safety_point_3: "स्पीडो अलर्ट के लिए समर्पित पुलिस लाइन।",
  safety_preview: "इमरजेंसी स्क्रीन प्रीव्यू",
  safety_current_ride: "वर्तमान राइड: शिवाजी चौक → स्टेशन रोड",
  safety_button: "ट्रैफिक पुलिस को इमरजेंसी कॉल",

  // How it works
  how_title: "यह कैसे काम करता है",
  how_passengers_title: "यात्रियों के लिए",
  how_passengers_1:
    "अपने रूट पर एक वेरिफाइड राइड खोजें और चुनें।",
  how_passengers_2: "अपनी राइड को मैप पर लाइव ट्रैक करें।",
  how_passengers_3: "अनुभव को रेट करें और रिवॉर्ड कमाएं।",
  how_riders_title: "राइडर्स के लिए",
  how_riders_1: "अपना रूट और समय डालकर राइड बनाएं।",
  how_riders_2: "मिलान हुए यात्रियों को लें और राइड शुरू करें।",
  how_riders_3: "ट्रैफिक कम करने में मदद करके रिवॉर्ड कमाएं।",

  // Stats
  stats_title: "स्पीडो का प्रभाव",
  stats_users: "जुड़े हुए यूज़र्स",
  stats_rides: "पूरी हुई राइड्स",
  stats_carbon: "लगभग कम हुआ कार्बन",
  stats_fuel: "बचा हुआ ईंधन",
  stats_completed_rides: "पूरी हुई ट्रिप्स",
  stats_crowd_reports: "पुष्ट नागरिक रिपोर्ट",
  stats_note:
    "जैसे‑जैसे ज़्यादा यूज़र्स जुड़ते हैं और राइड पूरी करते हैं, ये आँकड़े बदलते रहेंगे।",

  // Rewards
  rewards_title: "ज्यादा राइड, ज्यादा रिवॉर्ड",
  rewards_subtitle:
    "राइड पूरी करें और गिफ्ट, डिस्काउंट और बैज पाएं — आपके शहर को बेहतर बनाने के लिए धन्यवाद के रूप में।",
  rewards_label: "आपका अगला रिवॉर्ड",
  rewards_progress: "आपके अगले गिफ्ट के लिए 3 / 10 राइड पूरी।",

  // Roles
  roles_title: "ट्रैफिक पुलिस और सिटी अथॉरिटीज़ के लिए",
  roles_panel_title: "ट्रैफिक कंट्रोल पैनल",
  roles_panel_text:
    "लाइव रिपोर्ट देखें, राइडर्स को अप्रूव करें और एक ही जगह पर जाम के पैटर्न समझें।",
  roles_panel_button: "ट्रैफिक डैशबोर्ड खोलें",
  roles_city_title: "सिटी एनालिटिक्स",
  roles_city_text:
    "हीटमैप, टाइम ट्रेंड और पार्किंग प्रेशर ज़ोन देखकर बेहतर प्लानिंग निर्णय लें।",

  // Footer
  footer_tagline: "स्मार्ट, सुरक्षित सिटी राइड्स और ट्रैफिक कंट्रोल।",
  footer_privacy: "प्राइवेसी",
  footer_terms: "टर्म्स",
  footer_made_in: "भारतीय शहरों के लिए सोलापुर में बनाया गया।",
  
    nav_home: "होम",
    nav_how_it_works: "कैसे काम करता है",
    nav_traffic_map: "ट्रैफिक मैप",
    nav_parking: "पार्किंग",
    nav_speedo_stats: "स्पीडो स्टैट्स",
    nav_roadside: "सड़क सहायता",
    nav_contact: "संपर्क",
    nav_traffic_police: "ट्रैफिक पुलिस / एसएमसी",
    nav_login: "लॉगिन",
    nav_signup: "साइन अप",
    // inside translations.hi
pass_title: "सोलापुर में राइड खोजें",
pass_subtitle:
  "अपना रूट चुनें, भरोसेमंद स्थानीय राइडर्स देखें और सुरक्षित बाइक राइड रिक्वेस्ट करें।",

pass_accepted_badge: "राइड स्वीकार की गई:",
pass_label_contact: "संपर्क",
pass_label_vehicle_no: "वाहन नंबर",
pass_label_charge: "चार्ज",
pass_value_no_phone: "मोबाइल नहीं",
pass_value_not_provided: "उपलब्ध नहीं",
pass_confirm_vehicle_text:
  "मैं पुष्टि करता/करती हूँ कि यह वाहन नंबर वास्तव में आए वाहन से मेल खाता है।",

pass_controls_title: "राइड कंट्रोल",
pass_controls_hint: "कंट्रोल सक्षम करने के लिए वाहन की पुष्टि करें",
pass_btn_in_progress: "राइड जारी है",
pass_btn_start: "राइड शुरू करें",
pass_btn_end: "राइड समाप्त करें",
pass_btn_emergency: "इमरजेंसी (100 पर कॉल करें)",

pass_pending_title:
  "आपकी रिक्वेस्ट पर किसी राइडर के स्वीकार करने का इंतज़ार है",
pass_pending_sub:
  "आपकी रिक्वेस्ट आसपास के राइडर्स को भेजी गई है। कोई स्वीकार करेगा तभी यह सेक्शन अपडेट होगा.",

pass_form_title: "रूट खोजें",
pass_form_help:
  "पिकअप और ड्रॉप के लिए कोई मशहूर लैंडमार्क चुनें और नज़दीकी मिलते-जुलते राइड्स देखें।",
pass_pickup_label: "पिकअप",
pass_pickup_placeholder: "पिकअप",
pass_drop_label: "ड्रॉप",
pass_drop_placeholder: "ड्रॉप पॉइंट",
pass_time_label: "पसंदीदा समय",
pass_search_button: "रूट खोजें",

pass_routes_title: "उपलब्ध रूट्स",
pass_routes_subtitle:
  "अपने रूट पर जा रहे राइडर्स देखें और एक टैप में सीट रिक्वेस्ट करें।",
pass_routes_empty:
  "अभी कोई रूट नहीं मिला। पिकअप, ड्रॉप या समय बदलकर फिर कोशिश करें.",

pass_rider_label: "राइडर",
pass_rating_none: "अभी कोई रेटिंग नहीं",
pass_meta_vehicle: "वाहन नंबर",
pass_meta_seats: "सीट्स",
pass_meta_charge: "चार्ज",
pass_value_not_set: "सेट नहीं है",
pass_request_button: "सीट रिक्वेस्ट करें",

pass_rating_title: "अपने राइडर को रेट करें",
pass_rating_rider_label: "राइडर:",
pass_rating_field_label: "रेटिंग (1–5)",
pass_rating_submit: "रेटिंग सबमिट करें",
pass_rating_cancel: "रद्द करें",

pass_toast_fill_fields:
  "कृपया पिकअप, ड्रॉप और समय भरें.",
pass_toast_no_routes:
  "इस चयन के लिए कोई रूट नहीं मिला.",
pass_toast_search_error:
  "रूट खोजते समय त्रुटि हुई। कृपया दोबारा प्रयास करें.",
pass_toast_login: "सीट रिक्वेस्ट करने से पहले लॉगिन करें.",
pass_toast_request_sent: "रिक्वेस्ट राइडर को भेज दी गई है.",
pass_toast_request_error:
  "रिक्वेस्ट भेजते समय त्रुटि हुई। कृपया दोबारा प्रयास करें.",
pass_toast_confirm_vehicle:
  "कृपया पहले वाहन नंबर की पुष्टि करें.",
pass_toast_ride_started: "राइड शुरू हो गई.",
pass_toast_start_first: "कृपया पहले राइड शुरू करें.",
pass_toast_rider_missing: "राइडर की जानकारी नहीं मिल रही.",
pass_toast_rating_invalid:
  "कृपया 1 से 5 के बीच रेटिंग चुनें.",
pass_toast_rating_thanks:
  "राइडर को रेट करने के लिए धन्यवाद.",
pass_toast_rating_error:
  "रेटिंग सेव करते समय त्रुटि हुई। कृपया दोबारा प्रयास करें.",
// translations.hi
rider_title: "अपना रूट यात्रियों के साथ शेयर करें",
rider_subtitle:
  "राइड बनाएं, समय की विंडो और सीट्स सेट करें, और अपने रोज़ के रूट पर मिलने वाले यात्रियों को लें.",

rider_verification_title: "राइडर वेरिफिकेशन स्टेटस",
rider_verification_text:
  "साइनअप के समय अपलोड किए गए लाइसेंस के आधार पर ट्रैफ़िक पुलिस राइडर खाते वेरिफाई करती है. वेरिफाइड राइडर रूट बना सकते हैं और उन्हें ज़्यादा विज़िबिलिटी और भरोसा मिलता है.",

rider_status_none: "सबमिट नहीं किया",
rider_status_pending: "जाँच जारी",
rider_status_verified: "वेरिफाइड राइडर",
rider_status_rejected: "रिजेक्ट – दस्तावेज़ अपडेट करें",

rider_traffic_label: "नवीनतम ट्रैफिक अपडेट",
rider_form_title: "नई राइड बनाएं",
rider_form_help:
  "अपना पिकअप और ड्रॉप पॉइंट चुनें, समय की विंडो सेट करें और कितनी सीट्स देनी हैं तय करें.",

rider_pickup_label: "पिकअप",
rider_pickup_placeholder: "पिकअप पॉइंट चुनें",
rider_drop_label: "ड्रॉप",
rider_drop_placeholder: "ड्रॉप पॉइंट चुनें",
rider_start_time_label: "शुरू होने का समय (से)",
rider_end_time_label: "समाप्त होने का समय (तक)",
rider_seats_label: "उपलब्ध सीट्स",
rider_charge_label: "प्रति सीट चार्ज (₹)",
rider_create_button: "रूट बनाएं",

rider_requests_title: "आने वाली राइड रिक्वेस्ट्स",
rider_requests_subtitle:
  "जो यात्री आपके रूट से मैच होते हैं, वे सीट रिक्वेस्ट कर सकते हैं. वही रिक्वेस्ट स्वीकार करें जो आप सुरक्षित रूप से ले सकते हैं.",
rider_requests_empty:
  "अभी कोई रिक्वेस्ट नहीं है. जब यात्री आपका रूट खोजेंगे, रिक्वेस्ट यहाँ दिखेंगी.",

rider_request_passenger_id: "यात्री आईडी:",
rider_request_route_id: "रूट आईडी:",
rider_request_accept: "स्वीकार करें",
rider_request_reject: "रिजेक्ट करें",

rider_toast_login:
  "रूट बनाने के लिए कृपया राइडर के रूप में लॉगिन करें.",
rider_toast_fill_fields:
  "कृपया पिकअप, ड्रॉप, शुरू और खत्म होने का समय भरें.",
rider_toast_charge_invalid:
  "कृपया प्रति सीट वैध चार्ज दर्ज करें.",
rider_toast_time_not_allowed:
  "राइड केवल सुबह 6 बजे से रात 10 बजे तक ही अनुमति है.",
rider_toast_created: "रूट सफलतापूर्वक बनाया गया.",
rider_toast_create_error:
  "रूट बनाते समय त्रुटि हुई. कृपया दोबारा प्रयास करें.",
rider_toast_accept:
  "रिक्वेस्ट स्वीकार की गई. यात्री को आपकी जानकारी दिखेगी.",
rider_toast_accept_error:
  "रिक्वेस्ट स्वीकार करते समय त्रुटि हुई. कृपया दोबारा प्रयास करें.",
rider_toast_reject: "रिक्वेस्ट रिजेक्ट की गई.",
rider_toast_reject_error:
  "रिक्वेस्ट रिजेक्ट करते समय त्रुटि हुई. कृपया दोबारा प्रयास करें.",
  // translations.hi
police_login_title: "ट्रैफिक पुलिस एक्सेस",
police_login_subtitle:
  "सोलापुर ट्रैफिक पुलिस के लिए सुरक्षित पैनल, जहाँ से स्पीडो राइडर्स और यात्रियों को लाइव रूट सलाह भेजी जाती है.",
police_login_id_label: "पुलिस आईडी",
police_login_id_placeholder: "आधिकारिक आईडी दर्ज करें",
police_login_password_label: "पासवर्ड",
police_login_password_placeholder: "पासवर्ड दर्ज करें",
police_login_button: "पुलिस के रूप में लॉगिन",
police_login_note:
  "यह पैनल केवल अधिकृत अधिकारियों के लिए है. सभी कार्य टाइमस्टैम्प के साथ लॉग किए जाते हैं.",

police_panel_title: "ट्रैफिक पुलिस पैनल",
police_panel_subtitle:
  "कम अवधि के ट्रैफिक अलर्ट प्रकाशित करें जो स्पीडो ऐप में तुरंत राइडर्स और यात्रियों को दिखते हैं.",

police_hotspot_label: "ट्रैफिक हॉटस्पॉट",
police_hotspot_placeholder: "हॉटस्पॉट / क्षेत्र चुनें",

police_reason_label: "ट्रैफिक का कारण",
police_reason_placeholder: "कारण चुनें",
police_reason_accident: "दुर्घटना",
police_reason_vehicle_jam: "वाहनों की भीड़",
police_reason_roadwork: "सड़क कार्य / निर्माण",
police_reason_public_function: "सार्वजनिक कार्यक्रम / रैली",
police_reason_weather_disaster: "मौसम / आपदा",
police_reason_checkpoint: "पुलिस चेकपोस्ट",
police_reason_other: "अन्य",

police_msg_label: "ट्रैफिक अपडेट संदेश",
police_msg_placeholder:
  "उदाहरण: सातारस्ता और मार्केट यार्ड के पास भारी जाम, रात 9 बजे तक हॉटगी रोड का उपयोग करें.",

police_duration_label: "कितने समय के लिए (मिनट)",
police_post_button: "ट्रैफिक अपडेट पोस्ट करें",

police_preview_title: "राइडर्स को यह कैसे दिखेगा",
police_preview_text:
  "आपका अलर्ट चुनी गई अवधि में स्पीडो ऐप में सोलापुर के सभी यूज़र्स को लाइव बैनर के रूप में दिखता है.",
police_preview_point_1:
  "जाम, दुर्घटना या ब्लॉकेज से बचने के लिए रूट बदलने में मदद करता है.",
police_preview_point_2:
  "यात्रियों और राइडर्स दोनों को रीयल टाइम में दिखता है.",
police_preview_point_3:
  "आपके सेट किए गए समय के बाद ऑटोमेटिक बंद हो जाता है.",
police_preview_tip:
  "टिप: संदेश छोटा, स्पष्ट रखें और मुख्य चौराहे और समय ज़रूर लिखें.",

police_toast_login_ok: "ट्रैफिक पुलिस के रूप में लॉगिन हो गया.",
police_toast_login_fail: "गलत पुलिस क्रेडेंशियल.",
police_toast_msg_required:
  "कृपया ट्रैफिक अपडेट संदेश दर्ज करें.",
police_toast_duration_invalid:
  "कृपया मिनटों में मान्य समय दर्ज करें.",
police_toast_hotspot_required:
  "कृपया ट्रैफिक हॉटस्पॉट चुनें.",
police_toast_reason_required:
  "कृपया ट्रैफिक का कारण चुनें.",
police_toast_update_ok: "ट्रैफिक अपडेट पोस्ट हो गया.",
police_toast_update_error:
  "अपडेट पोस्ट करते समय त्रुटि हुई. कृपया दोबारा प्रयास करें.",
    contact_chip_label: "संपर्क और रिपोर्ट",
  contact_title: "स्पीडो टीम से संपर्क करें",
  contact_subtitle:
    "ट्रैफिक समस्या, पार्किंग दिक्कत या अन्य फीडबैक साझा करें ताकि स्पीडो सोलापुर के राइडर्स के लिए और मददगार बन सके.",

  contact_form_title: "रिपोर्ट / संदेश भेजें",
  contact_form_text:
    "इस फॉर्म का उपयोग ट्रैफिक हॉटस्पॉट, पार्किंग समस्या या ऐप से जुड़ी किसी भी दिक्कत को बताने के लिए करें। आपात स्थिति में हमेशा सीधे पुलिस या इमरजेंसी सेवा से संपर्क करें.",

  contact_field_name: "आपका नाम",
  contact_field_name_placeholder: "अपना नाम लिखें",
  contact_field_email: "ईमेल (वैकल्पिक)",
  contact_field_email_placeholder: "you@example.com",
  contact_field_type: "यह किस बारे में है?",
  contact_field_type_option_traffic: "ट्रैफिक / हॉटस्पॉट रिपोर्ट",
  contact_field_type_option_parking: "पार्किंग से सम्बंधित",
  contact_field_type_option_feedback: "सुझाव / फीडबैक",
  contact_field_type_option_issue: "ऐप समस्या / बग",
  contact_field_message: "विवरण",
  contact_field_message_placeholder:
    "स्थान, समय और आपने क्या देखा, लिखें। जैसे: \"शाम 6 बजे XYZ चौक के पास भारी ट्रैफिक, निर्माण कार्य के कारण एक लेन बंद.\"",

  contact_button_submit: "स्पीडो को भेजें",
  contact_button_submitting: "भेजा जा रहा है…",
  contact_success_message:
    "आपके संदेश के लिए धन्यवाद। स्पीडो टीम आपका रिपोर्ट जल्द से जल्द देखेगी.",

  contact_info_title: "अन्य संपर्क विकल्प",
  contact_info_text:
    "यदि मामला बहुत तत्काल नहीं है, तो इस फॉर्म का उपयोग करना सबसे आसान तरीका है। ज़रूरत पड़ने पर नीचे दी गई जानकारी भी उपयोग कर सकते हैं.",

  contact_info_support: "जनरल सपोर्ट",
  contact_info_police: "ट्रैफिक पुलिस समन्वय",
  contact_info_police_text:
    "सीधे समन्वय के लिए कृपया अपने आधिकारिक इंटरनल चैनल्स का उपयोग करें। स्पीडो मौजूदा पुलिस सिस्टम के साथ मिलकर काम करने के लिए design किया गया है.",
  contact_info_app_title: "स्पीडो ऐप के बारे में",
  contact_info_app_text:
    "स्पीडो सोलापुर के लिए बनाया गया एक पायलट प्रोजेक्ट है। ऐप में दिखाई देने वाला बाइक remix आइकन यही दिखाता है कि स्पीडो असली सिटी ट्रैफिक में दो‑पहिया वाहनों का गाइड है.",

  contact_info_disclaimer:
    "महत्वपूर्ण: स्पीडो आपातकालीन सेवाओं की जगह नहीं लेता। किसी भी दुर्घटना या जान‑लेवा स्थिति में तुरंत पुलिस या एम्बुलेंस हेल्पलाइन पर संपर्क करें.",

 hotspots_title: "सोलापुर के ट्रैफिक हॉटस्पॉट",
    hotspots_subtitle:
      "ऐसे चौराहों का लाइव व्यू जहाँ अक्सर जाम लगता है। स्पीडो के साथ सुरक्षित और स्मार्ट रूट प्लान करें।",
    hotspots_badge_high: "ज्यादा भीड़",
    hotspots_badge_medium: "मध्यम भीड़",
    hotspots_badge_low: "कम भीड़",
    hotspots_list_title: "आज के व्यस्त चौराहे",
    hotspots_list_subtitle:
      "किसी भी कार्ड या मार्कर पर टैप करके जानें कि जाम क्यों है और किस समय उस रास्ते से बचना चाहिए।",
    hotspot_1_title: "सेंट्रल बस स्टैंड – पीक आवर्स स्लो ट्रैफिक",
    hotspot_1_description:
      "भारी बसें, ऑटो और लोकल वाहनों के कारण 8–11 सुबह और 5–9 शाम के बीच गति कम रहती है।",
    hotspot_2_title: "NH 65 जंक्शन – सिटी + हाईवे ट्रैफिक",
    hotspot_2_description:
      "शहर और हाईवे वाहनों की क्रॉस मूवमेंट। खासकर शाम के समय थोड़ा अतिरिक्त समय लेकर चलें।",
    hotspot_3_title: "मार्केट एरिया जंक्शन – शाम की भीड़",
    hotspot_3_description:
      "बाजार, पार्किंग और दोपहिया वाहनों की वजह से 6–9 शाम के बीच सड़क काफी भरी रहती है।",
    hotspot_tip:
      "स्पीडो टिप: यात्रा शुरू करने से पहले यह मैप खोलें और अचानक लगने वाले जाम से बचें।",
  // roadside assistance
  roadside_title: "नज़दीकी रिपेयर और टोइंग",
  roadside_subtitle:
    "वाहन खराब हो गया? नज़दीकी मैकेनिक या टोइंग सेवा चुनें, एक छोटे संदेश में समस्या बताएं और एक टैप में संपर्क करें।",
  roadside_emergency_note:
    "दुर्घटना या चोट के लिए तुरंत 112 पर कॉल करें। Speedo आपको नज़दीकी रिपेयर और टोइंग सेवाओं तक पहुँचाता है — यह आपातकालीन सेवाओं का विकल्प नहीं है।",
  roadside_demo_note:
    "लाइव सेवा डेटा उपलब्ध नहीं होने से नमूना संपर्क दिखाए जा रहे हैं। Firebase कॉन्फ़िगर होने पर अधिकारी असली सेवाएँ जोड़ सकते हैं।",
  roadside_step_help_title: "1. अपनी आपातकालीन स्थिति बताएं",
  roadside_step_pick_title: "2. नज़दीकी सेवा चुनें",
  roadside_field_place: "आप कहाँ फँसे हैं?",
  roadside_field_place_placeholder: "जगह चुनें",
  roadside_field_issue: "क्या हुआ?",
  roadside_field_issue_placeholder: "समस्या चुनें",
  roadside_field_vehicle: "आपका वाहन",
  roadside_field_note: "अतिरिक्त विवरण (वैकल्पिक)",
  roadside_field_note_placeholder: "जैसे: फ्लाईओवर के पास, पीछला पहिया नहीं घूम रहा",
  roadside_empty: "अभी कोई रिपेयर या टोइंग सेवा जोड़ी नहीं गई है। अधिकारी इसी पेज से जोड़ सकते हैं।",
  roadside_live: "अभी उपलब्ध",
  roadside_away: "अभी दूर",
  roadside_choose: "चुनें",
  roadside_choose_other: "दूसरी सेवा चुनें",
  roadside_contact_title: "3. {{name}} से संपर्क",
  roadside_explain_hint:
    "मैकेनिक के आने से पहले आपकी समस्या समझने के लिए यह छोटा संदेश पढ़ें या भेजें।",
  roadside_call: "अभी कॉल करें",
  roadside_whatsapp: "WhatsApp पर भेजें",
  roadside_copy: "संदेश कॉपी करें",
  roadside_copy_ok: "संदेश कॉपी हो गया। SMS या WhatsApp में पेस्ट करें।",
  roadside_copy_fail: "कॉपी नहीं हो सका। टेक्स्ट चुनकर कॉपी करें।",
  roadside_logged_ok: "अनुरोध दर्ज हो गया ताकि पुलिस ब्रेकडाउन पैटर्न देख सके।",
  roadside_logged_fail: "अनुरोध दर्ज नहीं हो सका, लेकिन संपर्क विकल्प काम करते रहेंगे।",
  roadside_mark_handled: "पूरा हुआ चिह्नित करें",
  roadside_handled_ok: "अनुरोध पूरा हुआ। लूप बंद करने के लिए धन्यवाद।",
  roadside_handled_fail: "अनुरोध अपडेट नहीं हुआ।",
  roadside_status_open: "अनुरोध दर्ज — खुला",
  roadside_status_resolved: "अनुरोध पूरा",
  roadside_signin_note: "ट्रैक करने योग्य अनुरोध दर्ज करने के लिए साइन इन करें — कॉल और WhatsApp बिना खाते चलते हैं।",
  roadside_signin_action: "साइन इन",
  roadside_error_place_required: "पहले चुनें कि आप कहाँ फँसे हैं।",
  roadside_error_issue_required: "पहले चुनें कि क्या हुआ।",
  roadside_message_line_1: "वाहन आपातकाल: {{vehicle}} — {{issue}}",
  roadside_message_line_location: "जगह: {{place}}",
  roadside_message_line_note: "विवरण: {{note}}",
  roadside_message_line_via: "Speedo द्वारा भेजा गया। इस जगह मदत भेजें।",
  roadside_issue_flat_tyre: "टायर पंक्चर",
  roadside_issue_battery: "बैटरी खराब",
  roadside_issue_fuel: "ईंधन खत्म",
  roadside_issue_engine: "इंजन खराब",
  roadside_issue_brakes: "ब्रेक में दिक्कत",
  roadside_issue_accident: "दुर्घटना",
  roadside_issue_towing: "टोइंग चाहिए",
  roadside_issue_other: "अन्य",
  roadside_vehicle_bike: "बाइक",
  roadside_vehicle_car: "कार",
  roadside_vehicle_auto: "ऑटो",
  roadside_vehicle_other: "अन्य",
  roadside_service_repair: "रिपेयर",
  roadside_service_towing: "टोइंग",
  roadside_service_tyre: "टायर",
  roadside_service_battery: "बैटरी",
  roadside_service_fuel: "ईंधन",
  roadside_service_other: "अन्य",
  roadside_admin_title: "सेवा डायरेक्टरी प्रबंधन",
  roadside_admin_note:
    "पुलिस और एडमिन पुष्ट रिपेयर व टोइंग सेवाएँ जोड़ते हैं और उनकी उपलब्धता बदलते हैं।",
  roadside_admin_field_name: "सेवा का नाम",
  roadside_admin_name_placeholder: "जैसे: साई ऑटो वर्क्स",
  roadside_admin_field_phone: "फ़ोन (केवल अंक)",
  roadside_admin_field_services: "दी जाने वाली सेवाएँ",
  roadside_admin_field_note: "टिप्पणी (वैकल्पिक)",
  roadside_admin_note_placeholder: "जैसे: रात 10 बजे तक खुला",
  roadside_admin_add: "सेवा जोड़ें",
  roadside_admin_added: "सेवा शहर डायरेक्टरी में जोड़ी गई।",
  roadside_admin_error: "सेवा जोड़ी नहीं जा सकी। फ़ील्ड जाँचकर फिर कोशिश करें।",
  roadside_admin_error_name: "सेवा का नाम दर्ज करें।",
  roadside_admin_error_phone: "मान्य फ़ोन नंबर दर्ज करें (10 से 15 अंक)।",
  roadside_admin_error_place: "सेवा की जगह चुनें।",
  roadside_admin_error_services: "कम से कम एक सेवा प्रकार चुनें।",
  roadside_admin_availability: "उपलब्धता",
  roadside_admin_set_live: "उपलब्ध करें",
  roadside_admin_set_away: "दूर चिह्नित करें",
  roadside_admin_update_ok: "उपलब्धता अपडेट हुई।",
  roadside_admin_update_fail: "उपलब्धता अपडेट नहीं हुई।",
  emergency_roadside_link: "वाहन खराब? नज़दीकी रिपेयर व टोइंग देखें →",

  // community traffic reports

  // community traffic reports
  crowd_section_title: "नागरिकों की ट्रैफिक रिपोर्ट",
  crowd_section_subtitle:
    "जाम या अडचन दिखे? एक टैप में रिपोर्ट करें। ट्रैफिक पुलिस हर रिपोर्ट की पुष्टि करने के बाद ही वह सार्वजनिक अलर्ट और AI अनुमानों को प्रभावित करती है।",
  crowd_privacy_note:
    "रिपोर्ट में केवल जगह, प्रकार और आपकी टिप्पणी होती है — लोकेशन ट्रैकिंग या निजी जानकारी प्रकाशित नहीं होती।",
  crowd_signin_note: "ट्रैफिक रिपोर्ट करने और पुष्ट रिपोर्ट देखने के लिए साइन इन करें।",
  crowd_signin_action: "साइन इन",
  crowd_field_place: "कहाँ देखा?",
  crowd_field_place_placeholder: "जगह चुनें",
  crowd_field_kind: "क्या हो रहा है?",
  crowd_field_kind_placeholder: "प्रकार चुनें",
  crowd_field_severity: "कितनी गंभीर है?",
  crowd_field_severity_placeholder: "गंभीरता चुनें",
  crowd_field_note: "छोटी टिप्पणी जोड़ें (वैकल्पिक)",
  crowd_field_note_placeholder: "जैसे: एक तरफ पानी भरा है, बसें मोड़ दी गई हैं",
  crowd_field_duration: "कितनी देर रह सकता है? (मिनट)",
  crowd_kind_jam: "ट्रैफिक जाम",
  crowd_kind_construction: "सड़क निर्माण या मरम्मत",
  crowd_kind_event: "कार्यक्रम या भीड़",
  crowd_kind_hazard: "खतरा या अवरोध",
  crowd_kind_other: "अन्य",
  crowd_severity_low: "कम",
  crowd_severity_medium: "मध्यम",
  crowd_severity_high: "अधिक",
  crowd_status_pending: "समीक्षा लंबित",
  crowd_status_verified: "पुष्ट",
  crowd_status_rejected: "अपुष्ट",
  crowd_submit: "रिपोर्ट भेजें",
  crowd_submitting: "भेज रहे हैं…",
  crowd_success_toast: "रिपोर्ट भेजी गई। ट्रैफिक पुलिस जल्दी पुष्टि करेगी।",
  crowd_error_toast: "रिपोर्ट नहीं भेजी जा सकी। फिर कोशिश करें।",
  crowd_error_place_required: "जगह चुनें।",
  crowd_error_kind_required: "क्या हो रहा है, चुनें।",
  crowd_error_severity_required: "गंभीरता चुनें।",
  crowd_error_duration_invalid: "15 से 360 मिनट की अवधि दर्ज करें।",
  crowd_error_note_long: "टिप्पणी 200 अक्षरों में रखें।",
  crowd_list_title: "पुष्ट नागरिक रिपोर्ट",
  crowd_list_empty: "अभी कोई पुष्ट रिपोर्ट नहीं है।",
  crowd_list_error: "नागरिक रिपोर्ट अभी उपलब्ध नहीं हैं।",
  crowd_expires_note: "अपने आप हट जाएगा",
  crowd_police_title: "नागरिक रिपोर्ट क्यू",
  crowd_police_subtitle:
    "सही रिपोर्ट की पुष्टि करें या गलत रिपोर्ट अस्वीकार करें। पुष्ट रिपोर्ट अलर्ट और AI अनुमानों तक जाती हैं।",
  crowd_police_empty: "समीक्षा के लिए कोई रिपोर्ट नहीं है।",
  crowd_police_error: "रिपोर्ट क्यू अभी उपलब्ध नहीं है।",
  crowd_police_verify: "पुष्ट करें",
  crowd_police_reject: "अस्वीकार करें",
  crowd_police_verified_toast: "रिपोर्ट पुष्ट हुई और शहर फीड में प्रकाशित हुई।",
  crowd_police_rejected_toast: "रिपोर्ट अस्वीकार की गई।",
  crowd_police_action_error: "रिपोर्ट अपडेट नहीं हुई। फिर कोशिश करें।",

},
};

for (const language of Object.keys(supplementalTranslations)) {
  Object.assign(translations[language], supplementalTranslations[language]);
}

for (const language of Object.keys(uiTranslations)) {
  Object.assign(translations[language], uiTranslations[language]);
}

for (const language of Object.keys(aiTranslations)) {
  Object.assign(translations[language], aiTranslations[language]);
}

for (const language of Object.keys(rideSafetyTranslations)) {
  Object.assign(translations[language], rideSafetyTranslations[language]);
}

for (const language of Object.keys(progressTranslations)) {
  Object.assign(translations[language], progressTranslations[language]);
}

const translationCache = new Map();

function interpolate(template, values) {
  if (!values || typeof template !== "string") return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_match, key) =>
    values[key] === undefined || values[key] === null ? "" : String(values[key])
  );
}

export const createT = (language) => {
  const selected = translations[language] ? language : "en";
  if (!translationCache.has(selected)) {
    translationCache.set(selected, (key, values) =>
      interpolate(
        translations[selected]?.[key] ?? translations.en[key] ?? key,
        values
      )
    );
  }
  return translationCache.get(selected);
};
