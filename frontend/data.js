/* GrievEase demo data. The application copies these records into localStorage. */
window.PORTAL_DATA = {
  departments: [
    { name: 'Water Supply', icon: '💧', subjects: ['Irregular water supply','Water quality','Leakage or pipe damage','New water connection'] },
    { name: 'Roads & Transport', icon: '🛣️', subjects: ['Road damage','Street light issue','Traffic signal','Public transport'] },
    { name: 'Sanitation', icon: '♻️', subjects: ['Garbage collection','Drainage blockage','Public toilet','Pest control'] },
    { name: 'Education', icon: '📚', subjects: ['School facilities','Scholarship support','Teacher availability','Enrollment'] },
    { name: 'Health', icon: '🏥', subjects: ['Health centre services','Medicine availability','Public health concern','Ambulance service'] },
    { name: 'Electricity', icon: '⚡', subjects: ['Power outage','Damaged power line','New connection','Billing concern'] },
    { name: 'Housing', icon: '🏠', subjects: ['Housing support','Building concern','Public property','Scheme enquiry'] },
    { name: 'Public Safety', icon: '🛡️', subjects: ['Safety concern','Public nuisance','Unsafe public space','Other concern'] },
    { name: 'Other Services', icon: '🏛️', subjects: ['General enquiry','Document service','Application delay','Other'] }
  ],
  applications: [
    { number:'GS-2026-01842', name:'Aarav Sharma', service:'Water Connection Request', department:'Water Supply', date:'24 Oct 2026', delivery:'14 Nov 2026', status:'Pending', type:'Services' },
    { number:'GS-2026-01619', name:'Aarav Sharma', service:'Student Support Grant', department:'Education', date:'08 Oct 2026', delivery:'08 Nov 2026', status:'Approved', type:'Schemes' },
    { number:'GS-2026-01428', name:'Aarav Sharma', service:'Street Light Repair', department:'Roads & Transport', date:'29 Sep 2026', delivery:'20 Oct 2026', status:'Rejected', type:'Services' },
    { number:'GS-2026-01206', name:'Aarav Sharma', service:'Family Health Card', department:'Health', date:'12 Sep 2026', delivery:'12 Oct 2026', status:'Approved', type:'Schemes' },
    { number:'GS-2026-01081', name:'Aarav Sharma', service:'Waste Collection Request', department:'Sanitation', date:'26 Aug 2026', delivery:'16 Sep 2026', status:'Pending', type:'Services' }
  ],
  grievances: [
    { id:'GRV-2026-1048', department:'Water Supply', subject:'Irregular water supply', details:'Water supply has been irregular in our street for the past week. Could the team please inspect the line?', status:'Pending', date:'30 Oct 2026', area:'Lake View Road', location:'Ward 12, Jaipur', timeline:[['Submitted','30 Oct 2026'],['Acknowledged','31 Oct 2026']] },
    { id:'GRV-2026-0981', department:'Sanitation', subject:'Garbage collection', details:'The community collection point has not been cleared this week.', status:'Disposed', date:'24 Oct 2026', area:'Green Park', location:'Ward 8, Jaipur', timeline:[['Submitted','24 Oct 2026'],['In progress','25 Oct 2026'],['Disposed','28 Oct 2026']] },
    { id:'GRV-2026-0814', department:'Roads & Transport', subject:'Street light issue', details:'The street light near the public garden is not working.', status:'Auto Registered', date:'18 Oct 2026', area:'Central Avenue', location:'Ward 5, Jaipur', timeline:[['Submitted','18 Oct 2026'],['Auto registered','18 Oct 2026']] }
  ],
  profile: { name:'Aarav Sharma', email:'aarav.sharma@email.com', phone:'+91 98765 43210', father:'Rakesh Sharma', gender:'Male', idProof:'Aadhaar Card', idNumber:'XXXX XXXX 4821', country:'India', state:'Rajasthan', district:'Jaipur', areaType:'Urban', block:'', panchayat:'', village:'', city:'Jaipur', ward:'12', pin:'302001' },
  locations: { Rajasthan: { Jaipur: { rural:{ blocks:['Sanganer','Amber','Chomu'], villages:['Bagru','Sanganer','Kukas'] }, urban:{ cities:['Jaipur','Ajmer','Jodhpur'], wards:['Ward 5','Ward 8','Ward 12','Ward 16'] } }, Jodhpur:{rural:{blocks:['Luni','Bhopalgarh'],villages:['Luni','Mandore']},urban:{cities:['Jodhpur'],wards:['Ward 1','Ward 4','Ward 9']}} } }
};
