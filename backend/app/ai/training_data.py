"""
GrievEase Civic Complaint Platform - Synthetic Training Dataset

=============================================================================
DISCLOSURE NOTICE:
The training dataset contained in this file consists entirely of SYNTHETIC and
REPRESENTATIVE civic complaint examples generated for the development, training,
and demonstration of the GrievEase NLP classification module.
This data DOES NOT originate from real municipal records, confidential citizen
submissions, or government archives. All names, ward numbers, and specific
scenarios are fictitious and used solely to train machine learning models to
recognize civic domain patterns.
=============================================================================
"""

from typing import List, Dict

CATEGORIES: List[str] = [
    "Water Supply",
    "Electricity",
    "Roads and Infrastructure",
    "Sanitation and Waste Management",
    "Public Transport",
    "Education",
    "Healthcare",
    "Public Safety",
    "Administrative Services",
    "Other",
]

# Comprehensive synthetic training dataset: minimum 15 examples per category (170 total)
TRAINING_DATA: List[Dict[str, str]] = [
    # -------------------------------------------------------------------------
    # Category: Water Supply (17 examples)
    # -------------------------------------------------------------------------
    {
        "text": "Main water pipeline burst on MG Road causing massive water loss and street flooding. No water in Sector 14.",
        "category": "Water Supply",
    },
    {
        "text": "No tap water supply in Sector 14 for the past 48 hours without any prior notice from municipal authorities.",
        "category": "Water Supply",
    },
    {
        "text": "Contaminated yellow foul-smelling tap water flowing into residential homes in Ward 5. Children falling sick.",
        "category": "Water Supply",
    },
    {
        "text": "Severely low water pressure on third and fourth floors in Block C apartments. Water barely trickles from taps.",
        "category": "Water Supply",
    },
    {
        "text": "Illegal water pump booster connections directly attached to municipal supply lines by commercial shops in market.",
        "category": "Water Supply",
    },
    {
        "text": "Faulty digital water meter showing astronomical billing of Rs. 18,000 despite zero water consumption in locked house.",
        "category": "Water Supply",
    },
    {
        "text": "Drinking water tanker has not arrived for three consecutive days in Shanti Nagar slum cluster, residents in distress.",
        "category": "Water Supply",
    },
    {
        "text": "Municipal overhead water tank has had an open broken cover allowing dead birds and filth to enter drinking supply.",
        "category": "Water Supply",
    },
    {
        "text": "Underground water leakage near community center causing seepage into building foundations and severe water wastage.",
        "category": "Water Supply",
    },
    {
        "text": "Rusty muddy water coming from municipal taps causing severe stomach sickness and vomiting among colony residents.",
        "category": "Water Supply",
    },
    {
        "text": "Water booster pump station in Zone 3 is non-operational due to broken valve since Thursday; entire locality dry.",
        "category": "Water Supply",
    },
    {
        "text": "Broken public standpost tap wasting hundreds of gallons of clean drinking water continuously near bus terminus.",
        "category": "Water Supply",
    },
    {
        "text": "Sludge and sewage mixing into the fresh water distribution pipeline near Railway Colony; tap water is completely black.",
        "category": "Water Supply",
    },
    {
        "text": "Water supply timing cut down to barely 15 minutes daily at 4 AM without adequate warning or pressure.",
        "category": "Water Supply",
    },
    {
        "text": "New water connection application pending for six months despite paying all requisite municipal pipeline fees.",
        "category": "Water Supply",
    },
    {
        "text": "High chlorine smell and chemical residue in tap water causing skin irritation and eye burning across Pocket 2.",
        "category": "Water Supply",
    },
    {
        "text": "Submerged valve box flooded with rainwater preventing residents from accessing water shutoff valve during pipe rupture.",
        "category": "Water Supply",
    },

    # -------------------------------------------------------------------------
    # Category: Electricity (17 examples)
    # -------------------------------------------------------------------------
    {
        "text": "Complete blackout in Sector 9 following a loud blast at the main distribution transformer. Sparks flying everywhere.",
        "category": "Electricity",
    },
    {
        "text": "Overhead high-voltage electric wires dangling dangerously low across the school pedestrian path; risk of electrocution.",
        "category": "Electricity",
    },
    {
        "text": "Streetlights on Outer Ring Road have remained switched off for two weeks, creating total darkness and accident hazard.",
        "category": "Electricity",
    },
    {
        "text": "Electricity pole leaning precariously at a 45-degree angle after thunderstorm near Ward 8 market; could collapse on pedestrians.",
        "category": "Electricity",
    },
    {
        "text": "Severe voltage fluctuations blowing out household appliances, air conditioners, and refrigerators in Block A.",
        "category": "Electricity",
    },
    {
        "text": "Unannounced power cut lasting over 14 hours during extreme summer heatwave in Civil Lines; senior citizens suffering.",
        "category": "Electricity",
    },
    {
        "text": "Open electrical junction box with exposed live wires sparking near children's playground in City Park.",
        "category": "Electricity",
    },
    {
        "text": "Commercial warehouse stealing electricity through illegal hooking directly from the main 11kV transmission pole.",
        "category": "Electricity",
    },
    {
        "text": "Inflated electric bill of Rs. 45,000 received for an unoccupied locked residential flat; meter inspection requested.",
        "category": "Electricity",
    },
    {
        "text": "Frequent power tripping every twenty minutes damaging electronic equipment and water motors in Phase 2.",
        "category": "Electricity",
    },
    {
        "text": "Transformer oil leakage observed pooling on the sidewalk creating severe fire hazard and slippery road conditions.",
        "category": "Electricity",
    },
    {
        "text": "Electric meter burnt during lightning surge; electricity department not replacing it despite multiple tickets filed.",
        "category": "Electricity",
    },
    {
        "text": "Streetlight timer faulty; lights stay illuminated all day wasting power and turn off automatically at sunset.",
        "category": "Electricity",
    },
    {
        "text": "Underground electric cable ruptured during municipal trench digging work, shutting off power to entire neighborhood.",
        "category": "Electricity",
    },
    {
        "text": "Power surge destroyed computer equipment at the local public library; seeking urgent technical inspection and compensation.",
        "category": "Electricity",
    },
    {
        "text": "Live wire touching metal tin shed of bus stop giving mild electric shocks to commuters during rain.",
        "category": "Electricity",
    },
    {
        "text": "Replacement of burnt distribution fuse on power pole delayed for 18 hours by zonal substation staff.",
        "category": "Electricity",
    },

    # -------------------------------------------------------------------------
    # Category: Roads and Infrastructure (17 examples)
    # -------------------------------------------------------------------------
    {
        "text": "Massive deep pothole on NH-8 service lane causing multiple two-wheeler accidents and tire blowouts.",
        "category": "Roads and Infrastructure",
    },
    {
        "text": "Pedestrian footbridge near metro station has rusted corroded railings, missing bolts, and loose concrete slabs.",
        "category": "Roads and Infrastructure",
    },
    {
        "text": "Traffic signals at the busy four-way intersection of MG Road and Ring Road are dead, causing continuous gridlock.",
        "category": "Roads and Infrastructure",
    },
    {
        "text": "Road caved in creating a 5-foot sinkhole right after monsoon rains near Sector 18 roundabout; immediate barricading needed.",
        "category": "Roads and Infrastructure",
    },
    {
        "text": "Broken pavement slabs and missing paver tiles making sidewalk completely impassable for wheelchair users and the elderly.",
        "category": "Roads and Infrastructure",
    },
    {
        "text": "Unfinished road resurfacing left covered in loose gravel causing severe skidding of motorbikes and cyclists.",
        "category": "Roads and Infrastructure",
    },
    {
        "text": "Stormwater drains blocked causing knee-deep road flooding and traffic standstill after moderate rain.",
        "category": "Roads and Infrastructure",
    },
    {
        "text": "Missing speed breaker markings and warning signboards near government primary school gate; vehicles overspeeding.",
        "category": "Roads and Infrastructure",
    },
    {
        "text": "Concrete median divider broken into heavy pieces scattered across the fast lane on the flyover.",
        "category": "Roads and Infrastructure",
    },
    {
        "text": "Manhole cover missing in the middle of a busy unlit street creating a deadly trap for commuters at night.",
        "category": "Roads and Infrastructure",
    },
    {
        "text": "Crash guard rails along canal road are broken away after a truck collision and have not been replaced for months.",
        "category": "Roads and Infrastructure",
    },
    {
        "text": "Unregulated construction materials and gravel dumped on public road blocking half the lane on Church Road.",
        "category": "Roads and Infrastructure",
    },
    {
        "text": "Road widening work abandoned midway with deep trenches left unbarricaded without safety warning lights.",
        "category": "Roads and Infrastructure",
    },
    {
        "text": "Zebra crossing markings completely faded at high-traffic school zone crossing; pedestrians cannot cross safely.",
        "category": "Roads and Infrastructure",
    },
    {
        "text": "Structural cracks visible under the pillars of the railway overbridge near Station Road; urgent audit required.",
        "category": "Roads and Infrastructure",
    },
    {
        "text": "Illegal concrete speed breakers constructed by private residents causing underbody damage to ambulances and low vehicles.",
        "category": "Roads and Infrastructure",
    },
    {
        "text": "Flyover expansion joint gap has widened significantly causing violent jolts to passing vehicles and loose iron plates.",
        "category": "Roads and Infrastructure",
    },

    # -------------------------------------------------------------------------
    # Category: Sanitation and Waste Management (17 examples)
    # -------------------------------------------------------------------------
    {
        "text": "Municipal garbage truck has not visited Shastri Nagar for seven days, leaving rotting trash piles on the roadside.",
        "category": "Sanitation and Waste Management",
    },
    {
        "text": "Open sewer line overflowing with black foul effluent onto the residential street near Block D; terrible stench.",
        "category": "Sanitation and Waste Management",
    },
    {
        "text": "Illegal dumping of biomedical waste and used syringes behind the community health center in Ward 6.",
        "category": "Sanitation and Waste Management",
    },
    {
        "text": "Community garbage bin (dhalao) overflowing onto the main road attracting stray dogs, pigs, and cattle.",
        "category": "Sanitation and Waste Management",
    },
    {
        "text": "Unbearable stench from uncleared poultry market waste rotting near residential apartments on Link Road.",
        "category": "Sanitation and Waste Management",
    },
    {
        "text": "Stormwater drain clogged with plastic bags and debris preventing rainwater drainage and causing septic overflow.",
        "category": "Sanitation and Waste Management",
    },
    {
        "text": "Public urinal near bus depot has no running water, broken sanitary pipes, and is in an unusable filthy state.",
        "category": "Sanitation and Waste Management",
    },
    {
        "text": "Open burning of plastic and dry garbage by street sweepers in Sector 6 causing toxic smoke and breathing difficulties.",
        "category": "Sanitation and Waste Management",
    },
    {
        "text": "Dead animal carcass lying unattended on the sidewalk for over 24 hours despite multiple citizen helpline calls.",
        "category": "Sanitation and Waste Management",
    },
    {
        "text": "Commercial restaurants dumping untreated grease and cooking oil directly into the open municipal stormwater drain.",
        "category": "Sanitation and Waste Management",
    },
    {
        "text": "Sanitation workers refusing door-to-door waste collection unless paid unauthorized cash tips by residents.",
        "category": "Sanitation and Waste Management",
    },
    {
        "text": "Broken sewage manhole bubbling toxic gases and raw human waste into residential park walking track.",
        "category": "Sanitation and Waste Management",
    },
    {
        "text": "Accumulation of stagnant green wastewater in vacant municipal plot breeding thousands of mosquitoes; dengue risk.",
        "category": "Sanitation and Waste Management",
    },
    {
        "text": "Lack of separate dry and wet waste collection bins in municipal market complex leading to mixed waste accumulation.",
        "category": "Sanitation observations",
        "category": "Sanitation and Waste Management",
    },
    {
        "text": "Chemical factory effluent discharged directly into open neighborhood nullah without treatment, polluting groundwater.",
        "category": "Sanitation and Waste Management",
    },
    {
        "text": "Overflowing septic tank in primary government school compound creating severe health hazard for students and teachers.",
        "category": "Sanitation and Waste Management",
    },
    {
        "text": "Plastic waste and discarded packaging littered across public botanical park grounds without any sweeping staff.",
        "category": "Sanitation and Waste Management",
    },

    # -------------------------------------------------------------------------
    # Category: Public Transport (17 examples)
    # -------------------------------------------------------------------------
    {
        "text": "Route 421 city bus is consistently delayed by over an hour every morning during peak office rush hours.",
        "category": "Public Transport",
    },
    {
        "text": "City bus overcrowded to dangerous levels with passengers hanging on footboards and doors left open during transit.",
        "category": "Public Transport",
    },
    {
        "text": "Bus stop shelter demolished three months ago; commuters forced to stand in heavy rain and scorching sun on highway.",
        "category": "Public Transport",
    },
    {
        "text": "Bus driver was rash driving, speeding over 80 km/h, jumped two red lights, and refused to stop at designated stop.",
        "category": "Public Transport",
    },
    {
        "text": "No direct public bus connectivity from New Suburb colony to the central railway station; commuters stranded.",
        "category": "Public Transport",
    },
    {
        "text": "Bus conductor refused to issue ticket receipt after collecting Rs. 25 cash fare from passenger on Route 55.",
        "category": "Public Transport",
    },
    {
        "text": "Digital display board and GPS tracking in electric buses non-functional on Route 108; arrival timings unknown.",
        "category": "Public Transport",
    },
    {
        "text": "Wheelchair hydraulic ramp on low-floor public bus was defective; driver refused to assist disabled person boarding.",
        "category": "Public Transport",
    },
    {
        "text": "Air conditioning on city express bus non-functional during 42°C heatwave while charging premium AC ticket fare.",
        "category": "Public Transport",
    },
    {
        "text": "Bus conductors repeatedly refusing to honor government concession passes for senior citizens and students.",
        "category": "Public Transport",
    },
    {
        "text": "State transport bus broke down in the middle of highway; replacement bus not dispatched for 4 hours leaving passengers stranded.",
        "category": "Public Transport",
    },
    {
        "text": "Rash driver slammed emergency brakes suddenly causing elderly passenger to fall and sustain head injury.",
        "category": "Public Transport",
    },
    {
        "text": "Public transport bus stop bay encroached by illegal auto-rickshaw parking preventing buses from pulling into stop safely.",
        "category": "Public Transport",
    },
    {
        "text": "Night bus service abruptly cancelled on route 15 leaving late-shift female workers stranded without transport.",
        "category": "Public Transport",
    },
    {
        "text": "Rude bus conductor verbally abused female passenger who asked for change after handing currency note.",
        "category": "Public Transport",
    },
    {
        "text": "Drunk public bus driver caught by passengers after driving dangerously on the wrong side of the road.",
        "category": "Public Transport",
    },
    {
        "text": "Overcharging of fares on suburban feeder buses without displaying updated printed tariff charts or stage distance.",
        "category": "Public Transport",
    },

    # -------------------------------------------------------------------------
    # Category: Education (17 examples)
    # -------------------------------------------------------------------------
    {
        "text": "Government primary school in Ward 11 has been locked and closed for four consecutive working days without notice.",
        "category": "Education",
    },
    {
        "text": "Mathematics teacher in Class 10 has been absent for three weeks without any substitute teacher assigned for syllabus.",
        "category": "Education",
    },
    {
        "text": "Free textbooks and notebooks for academic year have not been distributed to Grade 6 students yet halfway into term.",
        "category": "Education",
    },
    {
        "text": "School building roof has severe structural cracks and plaster falling onto students' desks during class sessions.",
        "category": "Education",
    },
    {
        "text": "Mid-day meal served to children was spoiled, stale, had insects, and caused food poisoning symptoms in 12 pupils.",
        "category": "Education",
    },
    {
        "text": "No clean drinking water available in primary school; children forced to drink from contaminated uninspected borewell.",
        "category": "Education",
    },
    {
        "text": "Separate functional toilets for girl students are missing or kept permanently locked in senior secondary school.",
        "category": "Education",
    },
    {
        "text": "Ceiling fan in classroom fell down barely missing a student; electrical wiring is exposed and hazardous throughout school.",
        "category": "Education",
    },
    {
        "text": "School boundary wall collapsed allowing stray dogs and unauthorized anti-social elements into school playground.",
        "category": "Education",
    },
    {
        "text": "Headmaster demanding illegal cash donations for issuing class transfer certificates (TC) to graduating students.",
        "category": "Education",
    },
    {
        "text": "Science laboratory has zero chemicals, broken apparatus, and has remained locked for two academic years.",
        "category": "Education",
    },
    {
        "text": "No electricity or functioning lights in classroom; students forced to study in near-dark conditions during cloudy weather.",
        "category": "Education",
    },
    {
        "text": "Special educator post for children with learning disabilities vacant for over 18 months despite government sanction.",
        "category": "Education",
    },
    {
        "text": "Mid-day meal kitchen cook not wearing hygiene caps and cooking area infested with rodents, flies, and dirty utensils.",
        "category": "Education",
    },
    {
        "text": "School playground converted into illegal parking lot by nearby commercial wedding hall on weekends and weekdays.",
        "category": "Education",
    },
    {
        "text": "Lack of benches and desks; 60 Grade 3 students forced to sit on damp cold floor during winter months.",
        "category": "Education",
    },
    {
        "text": "High school principal refusing admission to economically weaker section (EWS) quota students despite valid allotment letters.",
        "category": "Education",
    },

    # -------------------------------------------------------------------------
    # Category: Healthcare (17 examples)
    # -------------------------------------------------------------------------
    {
        "text": "Essential diabetes and hypertension medicines completely out of stock at primary health center for two months.",
        "category": "Healthcare",
    },
    {
        "text": "Duty doctor at district hospital emergency ward absent during night shift while critical patients waited in pain.",
        "category": "Healthcare",
    },
    {
        "text": "Hospital general ward filthy with bloodstained sheets, uncleaned bedpans, and cockroach infestation near beds.",
        "category": "Healthcare",
    },
    {
        "text": "Government emergency ambulance delayed by 2 hours resulting in patient death before reaching ICU ward.",
        "category": "Healthcare",
    },
    {
        "text": "Free polio, hepatitis, and measles vaccination vaccines unavailable at urban primary health center for 3 weeks.",
        "category": "Healthcare",
    },
    {
        "text": "Government hospital ultrasound and X-ray machines out of order for 6 months forcing patients to costly private clinics.",
        "category": "Healthcare",
    },
    {
        "text": "ICU ward air conditioning broken down causing severe distress and fever spikes to critically ill post-operative patients.",
        "category": "Healthcare",
    },
    {
        "text": "Hospital ward staff demanding unauthorized bribes of Rs. 500 to provide a stretcher and wheel patients inside.",
        "category": "Healthcare",
    },
    {
        "text": "Expired cough syrups and antibiotics distributed at municipal dispensary in Block C; immediate audit needed.",
        "category": "Healthcare",
    },
    {
        "text": "Stray dogs roaming freely inside the post-natal maternity ward creating risk of rabies and severe infections to newborns.",
        "category": "Healthcare",
    },
    {
        "text": "Oxygen cylinders in trauma care center found empty and backup manifold system malfunctioning during patient resuscitation.",
        "category": "Healthcare",
    },
    {
        "text": "Pathological lab technician refusing blood test samples unless paid cash under the table without issuing official receipt.",
        "category": "Healthcare",
    },
    {
        "text": "Mortuary freezer out of order causing decomposing dead bodies and unbearable foul stench across hospital ground floor.",
        "category": "Healthcare",
    },
    {
        "text": "Lack of sterile bandages and anti-rabies vaccine in emergency room following street dog bite incidents in locality.",
        "category": "Healthcare",
    },
    {
        "text": "Radiologist absent for two weeks; accident victims unable to get emergency trauma scans performed.",
        "category": "Healthcare",
    },
    {
        "text": "Dialysis machines at district medical facility broken down; kidney patients turned away without life-saving care.",
        "category": "Healthcare",
    },
    {
        "text": "Biohazard medical waste bags lying unsealed near drinking water cooler in civil hospital lobby.",
        "category": "Healthcare",
    },

    # -------------------------------------------------------------------------
    # Category: Public Safety (17 examples)
    # -------------------------------------------------------------------------
    {
        "text": "Dark unlit stretch near girls hostel with broken streetlights has become a hub for street harassment and stalking.",
        "category": "Public Safety",
    },
    {
        "text": "Drunk driving and high-speed reckless drag racing taking place every night on Sector 15 boulevard; fatal accident risk.",
        "category": "Public Safety",
    },
    {
        "text": "Daylight chain snatching and armed mobile phone theft committed by bike-borne criminals at main market gate.",
        "category": "Public Safety",
    },
    {
        "text": "Groups of anti-social elements consuming alcohol and harassing women and families at public community park after sunset.",
        "category": "Public Safety",
    },
    {
        "text": "Severe multi-vehicle head-on collision at blind curve on bypass road; no crash barrier or police speed check patrol.",
        "category": "Public Safety",
    },
    {
        "text": "Domestic violence complaint made to local women's helpline ignored with no officer sent to investigate situation.",
        "category": "Public Safety",
    },
    {
        "text": "Illegal sale of illicit country liquor and narcotics happening openly near school boundary wall in Sector 4.",
        "category": "Public Safety",
    },
    {
        "text": "Stray dogs forming aggressive packs biting elderly pedestrians and school children in Sector 22.",
        "category": "Public Safety",
    },
    {
        "text": "Burglary and house break-ins in Block E residential sector have spiked; zero night police PCR patrols in area.",
        "category": "Public Safety",
    },
    {
        "text": "Extortion and physical threats by local goons demanding protection money (hafta) from small vegetable street vendors.",
        "category": "Public Safety",
    },
    {
        "text": "Fire safety equipment and fire hydrants in multi-story market complex dry and non-operational; massive fire danger.",
        "category": "Public Safety",
    },
    {
        "text": "Cyber financial fraud where pensioner lost savings; local police station refusing to register cyber crime FIR.",
        "category": "Public Safety",
    },
    {
        "text": "Missing teenager complaint not registered by sub-inspector who told parents to wait 48 hours without filing missing diary.",
        "category": "Public Safety",
    },
    {
        "text": "Illegal firecracker warehouse operating in dense residential area creating catastrophic explosion and fire hazard.",
        "category": "Public Safety",
    },
    {
        "text": "Mob violence and public brawl at market junction with stones pelted; emergency police call 112 unanswered.",
        "category": "Public Safety",
    },
    {
        "text": "Speeding truck hit pedestrian on zebra crossing and fled; traffic police CCTV cameras found dead and non-recording.",
        "category": "Public Safety",
    },
    {
        "text": "Abandoned open well in public ground without any barricade or fence; high risk of drowning for children.",
        "category": "Public Safety",
    },

    # -------------------------------------------------------------------------
    # Category: Administrative Services (17 examples)
    # -------------------------------------------------------------------------
    {
        "text": "Domicile and caste certificate verification pending for six months despite submitting all verified documents.",
        "category": "Administrative Services",
    },
    {
        "text": "Revenue officer demanded Rs. 2,000 cash bribe to sign land mutation and property record update in tehsil office.",
        "category": "Administrative Services",
    },
    {
        "text": "Dealing clerk at sub-registrar office was extremely rude, abusive, and tore up citizen's application form.",
        "category": "Administrative Services",
    },
    {
        "text": "Name and date of birth entered incorrectly on municipal birth certificate; correction request stuck for four months.",
        "category": "Administrative Services",
    },
    {
        "text": "Pension disbursement for disabled senior citizen stopped without notice or written explanation by social welfare desk.",
        "category": "Administrative Services",
    },
    {
        "text": "Right to Information (RTI) application filed 60 days ago has received zero response from Public Information Officer.",
        "category": "Administrative Services",
    },
    {
        "text": "Long queues and only 1 out of 8 counters operating at municipal citizen facilitation center (CFC); public waiting hours.",
        "category": "Administrative Services",
    },
    {
        "text": "Online portal for property tax payment crashing repeatedly and debiting money without issuing official payment receipt.",
        "category": "Administrative Services",
    },
    {
        "text": "Municipal clerk refused to accept building plan sanction form without payment to unofficial facilitation agent.",
        "category": "Administrative Services",
    },
    {
        "text": "Trade license renewal certificate not issued even 90 days after fee clearance and physical premises inspection.",
        "category": "Administrative Services",
    },
    {
        "text": "Voter ID card printed with wrong gender and photo; correction window refused by booth electoral registration officer.",
        "category": "Administrative Services",
    },
    {
        "text": "Marriage registration appointment cancelled without intimation after applicant waited five hours in sub-registrar office.",
        "category": "Administrative Services",
    },
    {
        "text": "Death certificate application rejected citing missing stamp that administrative officer himself forgot to endorse.",
        "category": "Administrative Services",
    },
    {
        "text": "Senior citizens made to stand in 4-hour queues in direct sun because electronic token machine was switched off.",
        "category": "Administrative Services",
    },
    {
        "text": "Grievance portal ticket marked 'Resolved' by administrative officer without any action taken on ground.",
        "category": "Administrative Services",
    },
    {
        "text": "Government compensation payment for flood-affected families delayed by bureaucratic red tape and missing files.",
        "category": "Administrative Services",
    },
    {
        "text": "Revenue inspector never visited site for land boundary demarcation despite three scheduled appointments and paid fees.",
        "category": "Administrative Services",
    },

    # -------------------------------------------------------------------------
    # Category: Other (17 examples)
    # -------------------------------------------------------------------------
    {
        "text": "General query regarding the procedure and eligibility documents needed to apply for rooftop solar panel subsidy.",
        "category": "Other",
    },
    {
        "text": "Mixed complaint regarding garbage dumping, low water pressure, and excessive noise from adjacent wedding banquet hall.",
        "category": "Other",
    },
    {
        "text": "Suggestion for municipal council to plant more indigenous flowering trees along central road verge for biodiversity.",
        "category": "Other",
    },
    {
        "text": "Unclear complaint with broken sentences: something bad happening please send someone soon to check locality.",
        "category": "Other",
    },
    {
        "text": "Noise pollution from unauthorized commercial loudspeaker playing beyond 11 PM near residential society.",
        "category": "Other",
    },
    {
        "text": "Citizens group expressing appreciation for the newly renovated community library in Model Town.",
        "category": "Other",
    },
    {
        "text": "Request for information regarding public park timings, gym equipment usage, and entry rules for pet dogs.",
        "category": "Other",
    },
    {
        "text": "Incoherent complaint with mixed numbers and gibberish text submitted through mobile app: urgent test 998811.",
        "category": "Other",
    },
    {
        "text": "Mixed issues in apartment complex involving parking dispute, security guard behavior, and basement drainage.",
        "category": "Other",
    },
    {
        "text": "Inquiry about schedule and venue for upcoming municipal town hall meeting and annual ward budget consultation.",
        "category": "Other",
    },
    {
        "text": "General feedback on improving the citizen portal user interface and mobile application loading speed.",
        "category": "Other",
    },
    {
        "text": "Complaint regarding aggressive stray pigeons nesting on municipal monument building ledges and dropping droppings.",
        "category": "Other",
    },
    {
        "text": "Dispute between two private shopkeepers over commercial display board placement on shared market building facade.",
        "category": "Other",
    },
    {
        "text": "Citizen expressing mixed grievances about traffic honking noise, stray cattle on streets, and lack of park benches.",
        "category": "Other",
    },
    {
        "text": "Recommendation to introduce online slot booking for visiting regional transport office to reduce waiting crowds.",
        "category": "Other",
    },
    {
        "text": "Incomprehensible text submitted: help problem check location urgently test abc 12345.",
        "category": "Other",
    },
    {
        "text": "Request for public library membership fee structure, book borrowing policy, and weekend opening hours.",
        "category": "Other",
    },
]
