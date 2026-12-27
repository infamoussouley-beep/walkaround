/* WALKAROUND sample-cars.js - sample cars (labelled Sample). Real photos credited. No fake sellers/numbers. */
(function () {
  'use strict';

  const SAMPLES = [
    {
      id:'sample_porsche',
      isSample:true,
      name:'Porsche 911 Turbo S',
      photo:'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c7/Porsche_992_Turbo_S_1X7A0411.jpg/960px-Porsche_992_Turbo_S_1X7A0411.jpg',
      photoAlt:'Porsche 911 Turbo S front view',
      photoCredit:'Alexander Migl, CC BY-SA 4.0, Wikimedia Commons',
      photoCreditUrl:'https://commons.wikimedia.org/wiki/File:Porsche_992_Turbo_S_1X7A0411.jpg',
      licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',
      details:{ year:2021, make:'Porsche', model:'911 Turbo S', trim:'Turbo S', engine:'3.7L flat-6 twin-turbo', body:'Coupe', price:'', mileage:12500, titleStatus:'clean', owners:'1', accidents:'none', lien:'no', city:'', contactName:'', contact:'', condExterior:'excellent', condInterior:'excellent', condMechanical:'excellent', condTyres:'excellent', service:'Service records available (sample listing).', problems:'', problemNone:true, reason:'Sample listing.', features:['AWD','Sport seats','Navigation','Backup camera','Bluetooth'], showVin:false, vin:'', fuel:'Gas', drive:'AWD', seats:4 },
      outsideShots:[], insideShots:[], clips:[], hotspots:[]
    },
    {
      id:'sample_urus',
      isSample:true,
      name:'Lamborghini Urus',
      photo:'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/98/2019_Lamborghini_Urus%2C_front_7.20.19.jpg/960px-2019_Lamborghini_Urus%2C_front_7.20.19.jpg',
      photoAlt:'Lamborghini Urus front view',
      photoCredit:'Kevauto, CC BY-SA 4.0, Wikimedia Commons',
      photoCreditUrl:'https://commons.wikimedia.org/wiki/File:2019_Lamborghini_Urus,_front_7.20.19.jpg',
      licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',
      details:{ year:2019, make:'Lamborghini', model:'Urus', trim:'Base', engine:'4.0L V8 twin-turbo', body:'SUV', price:'', mileage:24000, titleStatus:'clean', owners:'2', accidents:'none', lien:'no', city:'', contactName:'', contact:'', condExterior:'excellent', condInterior:'excellent', condMechanical:'excellent', condTyres:'good', service:'Service records available (sample listing).', problems:'', problemNone:true, reason:'Sample listing.', features:['AWD','Navigation','Backup camera','Leather seats','Bluetooth'], showVin:false, vin:'', fuel:'Gas', drive:'AWD', seats:5 },
      outsideShots:[], insideShots:[], clips:[], hotspots:[]
    },
    {
      id:'sample_ferrari',
      isSample:true,
      name:'Ferrari 296 GTS',
      photo:'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d6/Ferrari_296_GTS_DSC_6989.jpg/960px-Ferrari_296_GTS_DSC_6989.jpg',
      photoAlt:'Ferrari 296 GTS front view',
      photoCredit:'Alexander Migl, CC BY-SA 4.0, Wikimedia Commons',
      photoCreditUrl:'https://commons.wikimedia.org/wiki/File:Ferrari_296_GTS_DSC_6989.jpg',
      licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',
      details:{ year:2023, make:'Ferrari', model:'296 GTS', trim:'GTS', engine:'3.0L V6 hybrid', body:'Convertible', price:'', mileage:3200, titleStatus:'clean', owners:'1', accidents:'none', lien:'no', city:'', contactName:'', contact:'', condExterior:'excellent', condInterior:'excellent', condMechanical:'excellent', condTyres:'excellent', service:'Dealer maintained (sample listing).', problems:'', problemNone:true, reason:'Sample listing.', features:['Hybrid','Navigation','Backup camera','Leather seats','Bluetooth'], showVin:false, vin:'', fuel:'Hybrid', drive:'RWD', seats:2 },
      outsideShots:[], insideShots:[], clips:[], hotspots:[]
    }
  ];

  function getAll() { return SAMPLES.map(c => JSON.parse(JSON.stringify(c))); }
  function getById(id) { const c = SAMPLES.find(x => x.id === id); return c ? JSON.parse(JSON.stringify(c)) : null; }

  window.SampleCars = { getAll, getById, init: function(){} };
})();