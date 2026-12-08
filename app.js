const KEY='career-os-v1',today=()=>new Date().toISOString().slice(0,10),offset=n=>{let d=new Date();d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)},mins=n=>Math.floor(n/60)+'h '+(n%60)+'m',clone=o=>JSON.parse(JSON.stringify(o));
const seed={tasks:[{id:1,title:'IIT Hyderabad SAR flood mapping work block',category:'Project',date:today(),priority:'High',done:false},{id:2,title:'Practice Python data analysis',category:'Learning',date:today(),priority:'Medium',done:false},{id:3,title:'Review one Earth observation paper',category:'Research',date:today(),priority:'Low',done:false}],sessions:[],goal:90,course:{hours:0,minutes:0},courseProgress:{completedLessons:['9-0','9-1'],completedAssignments:[]},settings:{timezone:'Asia/Kolkata',dailyReminder:false,reminderTime:'20:30',weeklyReport:false,reportDay:'1',reportTime:'18:00'},skills:[
{name:'GIS fundamentals & spatial data',group:'1 · GIS & cartography',level:'Learning',evidence:'CRS, datums, projections, raster/vector models, geodatabases, topology, spatial joins and QA'},
{name:'QGIS',group:'1 · GIS & cartography',level:'Working proficiency',evidence:'Processing toolbox, raster calculator, vector analysis, layouts, plugins and reproducible projects'},
{name:'ArcGIS Pro & ArcGIS Online',group:'1 · GIS & cartography',level:'Not started',evidence:'Geoprocessing, geodatabases, ModelBuilder, web maps and sharing; use university access if available'},
{name:'Python foundations',group:'2 · Python & automation',level:'Practicing',evidence:'Functions, loops, files, exceptions, environments, Jupyter and reusable scripts'},
{name:'Git & GitHub',group:'2 · Python & automation',level:'Practicing',evidence:'Branches, commits, READMEs, issue tracking and reproducible repositories'},
{name:'NumPy, Pandas & SciPy',group:'2 · Python & automation',level:'Practicing',evidence:'Array operations, tabular cleaning, joins, time series and numerical workflows'},
{name:'Matplotlib, Seaborn & Plotly',group:'2 · Python & automation',level:'Learning',evidence:'Publication-quality plots, EDA and interactive visualisations'},
{name:'GeoPandas, Shapely & PyProj',group:'3 · Geospatial Python',level:'Learning',evidence:'Vector data, geometry operations, reprojection, spatial joins and spatial indexing'},
{name:'Rasterio, GDAL, Xarray & rioxarray',group:'3 · Geospatial Python',level:'Learning',evidence:'Raster IO, reprojection, masking, multiband arrays and raster time series'},
{name:'ArcPy & ArcGIS API for Python',group:'3 · Geospatial Python',level:'Not started',evidence:'Automate repeatable ArcGIS geoprocessing after ArcGIS Pro fundamentals'},
{name:'Google Earth Engine · JavaScript',group:'4 · Earth observation & GEE',level:'Not started',evidence:'Code Editor, ImageCollections, filters, masks, reducers, charts and exports'},
{name:'Earth Engine Python API & geemap',group:'4 · Earth observation & GEE',level:'Not started',evidence:'Authenticate, run reproducible notebook workflows and map results with geemap'},
{name:'Sentinel-2 & Landsat optical analysis',group:'4 · Earth observation & GEE',level:'Practicing',evidence:'Cloud masking, NDVI/NDWI/NDMI, composites, change detection and time series'},
{name:'Sentinel-1 SAR & ESA SNAP',group:'5 · Remote sensing & SAR',level:'Practicing',evidence:'GRD workflow, calibration, terrain correction, speckle, flood extraction and uncertainty'},
{name:'Statistics & spatial validation',group:'6 · Statistics & GeoAI',level:'Learning',evidence:'Sampling, hypothesis testing, confusion matrix, F1/IoU and spatial train/test splits'},
{name:'Scikit-learn, Random Forest & XGBoost',group:'6 · Statistics & GeoAI',level:'Not started',evidence:'Build interpretable baselines, feature engineering and leakage-safe spatial validation'},
{name:'SQL, PostGIS, COG & STAC',group:'7 · Geospatial data products',level:'Not started',evidence:'Spatial SQL, data catalogues, cloud-optimised rasters and reproducible access patterns'},
{name:'Streamlit, APIs & deployment',group:'7 · Geospatial data products',level:'Not started',evidence:'Package one validated analysis as a usable dashboard or small API'},
{name:'Scientific writing & cartography',group:'7 · Geospatial data products',level:'Practicing',evidence:'Methods, data provenance, accuracy assessment, limitations and clear map layouts'}
],projects:[{name:'IIT Hyderabad · SAR Flood Mapping',focus:'Sentinel-1 SAR · flood extent and damage analysis',status:'In progress',next:'Complete an approved, reproducible workflow with validation, uncertainty and documented limitations'},{name:'Anantapur Sentinel-2 NDVI Assessment',focus:'Sentinel-2 · NDVI · three-mandal assessment',status:'Completed',next:'Polish README, methods, map layouts, QA coverage and limitations'},{name:'Jaipur SAR Urban Expansion',focus:'SAR remote sensing · urban change',status:'In progress',next:'Complete comparable-date analysis, area estimates and validation discussion'},{name:'Cyclone Flood Evidence Mapping · Bapatla & Bhubaneswar',focus:'Sentinel-1 SAR · IMERG · INSAT',status:'Review',next:'Consolidate event timelines, official references, flood evidence and uncertainty'},{name:'CMAM Upper-Atmosphere Wavelet Analysis',focus:'CMAM30 · temperature perturbations · wavelets',status:'Review',next:'Prepare a concise methods note and reproducible figures'},{name:'GeoAI · Flood Susceptibility & Exposure Screening',focus:'Random Forest/XGBoost · terrain · rainfall · land cover · spatial validation',status:'Planned',next:'Create a labelled training dataset, interpretable baseline, spatial holdout evaluation and transparent uncertainty/exposure outputs'},{name:'Earth Observation Monitoring Dashboard',focus:'Streamlit · time series · geospatial outputs',status:'Planned',next:'Build one focused dashboard from a validated project'},{name:'Anantapur · Water & Crop Stress Monitoring',focus:'GEE · Sentinel-2/Landsat · vegetation and water time series',status:'Planned',next:'Build a seasonal monitoring workflow with NDVI/NDMI anomalies, rainfall context, mandal summaries and independent checks'},]};
let data=(()=>{try{return {...clone(seed),...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{return clone(seed)}})();
let supabaseClient=null,cloudUser=null,cloudReady=false,cloudSaveTimer=null;
function setCloudStatus(message){const el=document.getElementById('syncState');if(el)el.textContent=message;const panel=document.getElementById('cloudStatus');if(panel)panel.textContent='● '+message}
function save(){localStorage.setItem(KEY,JSON.stringify(data));render();scheduleCloudSave()}
function scheduleCloudSave(){if(!supabaseClient||!cloudUser||!cloudReady)return;clearTimeout(cloudSaveTimer);cloudSaveTimer=setTimeout(async()=>{setCloudStatus('Saving to cloud…');const {error}=await supabaseClient.from('career_os_data').upsert({user_id:cloudUser.id,data:data,updated_at:new Date().toISOString()},{onConflict:'user_id'});if(error){setCloudStatus('Cloud save failed — '+error.message);return}setCloudStatus('Synced · '+cloudUser.email)},700)}
async function syncCloudSession(session){
 cloudReady=false;cloudUser=session?.user||null;
 const btn=document.getElementById('authBtn');
 if(!cloudUser){if(btn)btn.textContent='Sign in to sync';setCloudStatus('Local mode · not signed in');return}
 if(btn)btn.textContent='Sign out';
 setCloudStatus('Loading cloud data…');
 const {data:row,error}=await supabaseClient.from('career_os_data').select('data').eq('user_id',cloudUser.id).maybeSingle();
 if(error){setCloudStatus('Cloud setup needed — run supabase/schema.sql');cloudReady=false;return}
 if(row?.data&&typeof row.data==='object'){
   data={...clone(seed),...row.data};
   const mergeMissing=(saved,defaults,key)=>{const items=Array.isArray(saved)?saved:[],known=new Set(items.map(x=>String(x?.[key]??'').trim().toLowerCase()));return [...items,...defaults.filter(x=>!known.has(String(x?.[key]??'').trim().toLowerCase()))]};
   data.skills=mergeMissing(migrateSkills(data.skills),seed.skills,'name');
   data.projects=mergeMissing(migrateProjects(data.projects),seed.projects,'name');
   data.courseProgress={...clone(seed.courseProgress),...(row.data.courseProgress||{})};
   localStorage.setItem(KEY,JSON.stringify(data));render();
 }else{
   const {error:insertError}=await supabaseClient.from('career_os_data').upsert({user_id:cloudUser.id,data:data,updated_at:new Date().toISOString()},{onConflict:'user_id'});
   if(insertError){setCloudStatus('Cloud save failed — '+insertError.message);return}
 }
 cloudReady=true;if(row?.data&&typeof row.data==='object')scheduleCloudSave();setCloudStatus('Synced · '+cloudUser.email);
}
async function initSupabase(){
 const cfg=window.CAREER_OS_CONFIG;
 if(!cfg?.url||!cfg?.publishableKey||!window.supabase?.createClient){setCloudStatus('Local mode · Supabase client unavailable');return}
 supabaseClient=window.supabase.createClient(cfg.url,cfg.publishableKey);
 document.getElementById('authBtn').onclick=async()=>{if(cloudUser){const {error}=await supabaseClient.auth.signOut();if(error)setCloudStatus('Sign-out failed — '+error.message)}else{document.getElementById('authMessage').textContent='';document.getElementById('authDialog').showModal()}};
 document.getElementById('authClose').onclick=()=>document.getElementById('authDialog').close();
 document.getElementById('authMode').onchange=()=>{document.getElementById('authPassword').autocomplete=document.getElementById('authMode').value==='signup'?'new-password':'current-password'};
 document.getElementById('authForm').onsubmit=async e=>{
  e.preventDefault();const email=document.getElementById('authEmail').value.trim(),password=document.getElementById('authPassword').value,mode=document.getElementById('authMode').value,submit=document.getElementById('authSubmit'),msg=document.getElementById('authMessage');
  submit.disabled=true;submit.textContent='Please wait…';msg.textContent='';
  try{
   let result;
   if(mode==='signup')result=await supabaseClient.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin+window.location.pathname}});
   else result=await supabaseClient.auth.signInWithPassword({email,password});
   if(result.error)throw result.error;
   if(mode==='signup'&&!result.data.session){msg.textContent='Account created. Check your inbox for the confirmation link, then return here and sign in.'}
   else{msg.textContent='Signed in. Loading your cloud workspace…';document.getElementById('authDialog').close();await syncCloudSession(result.data.session)}
  }catch(err){msg.textContent=err.message||'Authentication failed.'}
  finally{submit.disabled=false;submit.textContent='Continue'}
 };
 const {data:sessionData,error}=await supabaseClient.auth.getSession();
 if(error){setCloudStatus('Auth error — '+error.message);return}
 await syncCloudSession(sessionData.session);
 supabaseClient.auth.onAuthStateChange((_event,session)=>{setTimeout(()=>{syncCloudSession(session)},0)});
}
function skillGroup(name){
 const n=String(name||'').toLowerCase();
 if(/qgis|arcgis|cartograph|gis fundamental|spatial data/.test(n)) return '1 · GIS & cartography';
 if(/python|numpy|pandas|scipy|matplotlib|seaborn|plotly|git/.test(n)) return '2 · Python & automation';
 if(/geopandas|shapely|pyproj|rasterio|gdal|xarray|rioxarray|arcpy/.test(n)) return '3 · Geospatial Python';
 if(/earth engine|geemap|sentinel-2|landsat|optical/.test(n)) return '4 · Earth observation & GEE';
 if(/sar|snap/.test(n)) return '5 · Remote sensing & SAR';
 if(/statistics|validation|machine learning|scikit|xgboost|random forest/.test(n)) return '6 · Statistics & GeoAI';
 return '7 · Geospatial data products';
}
function migrateSkills(items){
 const rename={
  'Python':'Python foundations',
  'NumPy & Pandas':'NumPy, Pandas & SciPy',
  'GeoPandas & Shapely':'GeoPandas, Shapely & PyProj',
  'Rasterio & GDAL':'Rasterio, GDAL, Xarray & rioxarray',
  'Google Earth Engine':'Google Earth Engine · JavaScript',
  'Sentinel-1 SAR / ESA SNAP':'Sentinel-1 SAR & ESA SNAP',
  'Scikit-learn & XGBoost':'Scikit-learn, Random Forest & XGBoost',
  'SQL / PostGIS':'SQL, PostGIS, COG & STAC'
 };
 const unique=new Map();
 (Array.isArray(items)?items:[]).forEach(s=>{
  const name=rename[s.name]||s.name;
  if(!unique.has(name))unique.set(name,{...s,name,group:s.group||skillGroup(name)});
 });
 return [...unique.values()];
}
function migrateProjects(items){
 const unique=new Map();
 (Array.isArray(items)?items:[]).forEach(p=>{
  let item={...p};
  if(item.name==='GeoAI Flood Susceptibility'){
   item.name='GeoAI · Flood Susceptibility & Exposure Screening';
   item.focus='Random Forest/XGBoost · terrain · rainfall · land cover · spatial validation';
   if(item.next==='Define labelled data, predictors and a leakage-safe spatial validation design')item.next='Create a labelled training dataset, interpretable baseline, spatial holdout evaluation and transparent uncertainty/exposure outputs';
  }
  if(!unique.has(item.name))unique.set(item.name,item);
 });
 return [...unique.values()];
}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function monday(){let d=new Date();d.setDate(d.getDate()-(d.getDay()+6)%7);d.setHours(0,0,0,0);return d}
function inWeek(s){return new Date(s+'T12:00:00')>=monday()&&new Date(s+'T12:00:00')<=new Date()}
function ws(){return data.sessions.filter(s=>inWeek(s.date))}
function go(p){document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id==='page-'+p));document.querySelectorAll('.nav').forEach(x=>x.classList.toggle('active',x.dataset.page===p));document.getElementById('pageTitle').textContent=p==='skills'?'Career Main':p[0].toUpperCase()+p.slice(1)}
document.getElementById('nav').onclick=e=>{let b=e.target.closest('[data-page]');if(b)go(b.dataset.page)};document.addEventListener('click',e=>{let b=e.target.closest('[data-goto]');if(b)go(b.dataset.goto)});
function taskHTML(t){return '<div class="task-row '+(t.done?'done':'')+'"><input class="task-check" type="checkbox" data-task="'+t.id+'" '+(t.done?'checked':'')+'><div class="task-info"><b>'+esc(t.title)+'</b><small>'+esc(t.category)+' · '+esc(t.date)+'</small></div><span class="priority '+esc(t.priority)+'">'+esc(t.priority)+'</span></div>'}
function chart(){let days=Array.from({length:7},(_,i)=>offset(i-6)),vals=days.map(d=>data.sessions.filter(s=>s.date===d).reduce((a,s)=>a+Number(s.duration),0)),max=Math.max(60,...vals);document.getElementById('weekChart').innerHTML=days.map((d,i)=>'<div class="bar-col"><div class="bar '+(d===today()?'today':'')+'" style="height:'+Math.max(3,vals[i]/max*100)+'%" title="'+vals[i]+' min"></div><small>'+new Date(d+'T12:00:00').toLocaleDateString('en',{weekday:'short'})+'</small></div>').join('')}
function overview(){let s=ws(),total=s.reduce((a,x)=>a+Number(x.duration),0),t=data.tasks.filter(x=>inWeek(x.date));document.getElementById('weekHours').textContent=mins(total);document.getElementById('weekSessions').textContent=s.length+' sessions logged';document.getElementById('taskProgress').textContent=t.filter(x=>x.done).length+'/'+t.length;document.getElementById('activeProjects').textContent=data.projects.filter(x=>x.status==='In progress').length;document.getElementById('skillCount').textContent=data.skills.filter(x=>x.level!=='Not started').length;document.getElementById('goalDisplay').textContent=data.goal+' min';let tt=data.tasks.filter(x=>x.date===today());document.getElementById('todayTasks').innerHTML=tt.length?tt.map(taskHTML).join(''):'<div class="empty">No tasks scheduled for today.</div>';chart()}
function planner(){let d=document.getElementById('taskDate').value||today(),t=data.tasks.filter(x=>x.date===d);document.getElementById('taskList').innerHTML=t.length?t.map(taskHTML).join(''):'<div class="empty">No tasks for this date.</div>'}
document.addEventListener('change',e=>{
 if(e.target.matches('[data-task]')){let t=data.tasks.find(x=>x.id===Number(e.target.dataset.task));if(t){t.done=e.target.checked;save()}}
 if(e.target.matches('[data-course-lesson]')){
   const id=e.target.dataset.courseLesson,arr=data.courseProgress.completedLessons;
   data.courseProgress.completedLessons=e.target.checked?[...new Set([...arr,id])]:arr.filter(x=>x!==id);save();
 }
 if(e.target.matches('[data-course-assignment]')){
   const id=e.target.dataset.courseAssignment,arr=data.courseProgress.completedAssignments;
   data.courseProgress.completedAssignments=e.target.checked?[...new Set([...arr,id])]:arr.filter(x=>x!==id);save();
 }
});
document.getElementById('taskDate').value=today();document.getElementById('taskDate').onchange=planner;
document.getElementById('addTaskBtn').onclick=()=>{document.getElementById('newTaskDate').value=document.getElementById('taskDate').value||today();document.getElementById('taskDialog').showModal()};
document.getElementById('taskForm').onsubmit=e=>{e.preventDefault();data.tasks.push({id:Date.now(),title:newTaskTitle.value,category:newTaskCategory.value,date:newTaskDate.value||today(),priority:newTaskPriority.value,done:false});taskDialog.close();e.target.reset();save()};
document.getElementById('sessionForm').onsubmit=e=>{e.preventDefault();data.sessions.push({id:Date.now(),title:sessionTitle.value,category:sessionCategory.value,duration:Number(sessionDuration.value),notes:sessionNotes.value,date:today()});e.target.reset();sessionDuration.value=45;save()};
const road=[['DEC 2026 – JAN 2027','GIS fundamentals, QGIS & Python foundations','Lock down CRS/projections, raster and vector data, geodatabases, spatial joins, geoprocessing, cartography and spatial QA in QGIS. In parallel, strengthen Python, Jupyter, Git, NumPy and Pandas. Keep the existing IIT Hyderabad SAR work moving in a limited, supervisor-guided block.','Deliverable: a clean, documented GIS workflow and reusable Python notebook using a real study area.'],['FEB – MAR 2027','ArcGIS, geospatial Python & GEE foundations','Use ArcGIS Pro/Online where university or lab access is available. Practise GeoPandas, Shapely, PyProj, Rasterio, GDAL and Xarray. Learn GEE Code Editor basics, Sentinel-2 filtering/cloud masking, reducers, exports, then repeat the workflow with Python and geemap.','Deliverable: reproducible Sentinel-2 time-series workflow with maps, statistics and a clear data-provenance record.'],['APR – MAY 2027','Remote sensing depth & SAR flood intelligence','Strengthen optical indices and classification, then deepen Sentinel-1 processing in SNAP: GRD workflow, calibration, terrain correction, speckle, flood extraction, validation and uncertainty. Make the IIT Hyderabad work the main research deliverable and get approval before publishing supervisor-linked results.','Deliverable: validated SAR flood case study with methods, impact/exposure layers, accuracy notes and reproducible code.'],['JUN – JUL 2027','Statistics & practical geospatial machine learning','Use TuteDude Modules 12–23 to reinforce statistics and ML. Practise sampling, regression, Random Forest, boosting, clustering, PCA, model evaluation and class imbalance. Apply spatially separated validation; do not jump to deep learning before a sound baseline.','Deliverable: GeoAI flood-susceptibility baseline with labelled data, spatial holdout evaluation and uncertainty notes.'],['AUG – SEP 2027','Time series, spatial databases & usable products','Apply time-series concepts to vegetation, water or rainfall monitoring. Learn SQL/PostGIS, COG and STAC concepts, then package one validated workflow using Streamlit or a small API. Avoid learning deployment tools without a finished analysis to serve.','Deliverable: Anantapur water/crop-stress monitoring prototype or focused Earth-observation dashboard.'],['OCT – NOV 2027','Portfolio, applications & technical interviews','Polish three strong case studies, READMEs, maps, methods, accuracy evidence and limitations. Prepare a role-specific CV and practise Python, GIS, ArcGIS, GEE, SAR, statistics and project walkthroughs. Apply to geospatial data, Earth-observation and SAR roles.','Deliverable: evidence-led portfolio, interview notes and a targeted application pipeline.']];
function roadmap(){roadmapList.innerHTML=road.map(r=>'<article class="roadmap-card"><div class="month">'+r[0]+'</div><div><h3>'+r[1]+'</h3><p>'+r[2]+'</p></div><small>'+r[3]+'</small></article>').join('')}
const levels={'Not started':0,'Learning':25,'Practicing':50,'Working proficiency':75,'Proficient':100};
function skills(){
 const groups=[...new Set(data.skills.map(s=>s.group||skillGroup(s.name)))].sort();
 skillList.innerHTML=groups.map(g=>'<div class="skill-group"><h3>'+esc(g)+'</h3>'+data.skills.filter(s=>(s.group||skillGroup(s.name))===g).map(s=>'<div class="skill-row"><div><b>'+esc(s.name)+'</b><small>'+esc(s.evidence)+'</small></div><span class="level">'+esc(s.level)+'</span><div class="skill-meter"><span style="width:'+(levels[s.level]||0)+'%"></span></div></div>').join('')+'</div>').join('');
}
addSkillBtn.onclick=()=>skillDialog.showModal();skillForm.onsubmit=e=>{e.preventDefault();data.skills.push({name:newSkillName.value,level:newSkillLevel.value,evidence:newSkillEvidence.value});skillDialog.close();e.target.reset();save()};
function projects(){projectList.innerHTML=data.projects.map(p=>'<article class="project-card"><span class="eyebrow">'+esc(p.focus)+'</span><h3>'+esc(p.name)+'</h3><p>Next deliverable: '+esc(p.next)+'</p><div class="project-bottom"><span class="status">'+esc(p.status)+'</span><small>Portfolio item</small></div></article>').join('')}
addProjectBtn.onclick=()=>projectDialog.showModal();projectForm.onsubmit=e=>{e.preventDefault();data.projects.push({name:newProjectName.value,focus:newProjectFocus.value,status:newProjectStatus.value,next:newProjectNext.value});projectDialog.close();e.target.reset();save()};
const courseModules=[
{n:9,title:'Visualisation · Matplotlib, Seaborn & Plotly',duration:125,lessons:[['Matplotlib Visualisation','41m'],['Seaborn Visualisation','30m'],['Case study · Matplotlib & Seaborn','21m'],['Plotly','34m']],assignment:'Assignment 2'},
{n:10,title:'Exploratory Data Analysis (EDA)',duration:83,lessons:[['EDA 1','55m'],['EDA 2 · Transformation & Feature Engineering','29m']]},
{n:11,title:'Data Preprocessing',duration:90,lessons:[['Data wrangling · File handling','46m'],['Data Preprocessing','44m']]},
{n:12,title:'Statistics',duration:196,lessons:[['Descriptive statistics','39m'],['Inferential statistics','40m'],['Probability','46m'],['Hypothesis Testing 1','35m'],['Hypothesis test case study · Python','14m'],['Type I & Type II errors','22m']],assignment:'Assignment 3'},
{n:13,title:'ML Concepts & Types',duration:39.033333333,lessons:[['ML Concepts & Types','39m']]},
{n:14,title:'Simple Linear Regression',duration:75,lessons:[['Linear regression concept · Python OLS','50m'],['Simple Linear Regression 1','26m']]},
{n:15,title:'Multiple Linear Regression',duration:90,lessons:[['MLR · Evaluation techniques','33m'],['Multiple Linear Regression using Python','43m'],['Non-linear polynomial regression','14m']]},
{n:16,title:'Logistic Regression',duration:125,lessons:[['Logistic Regression concept','52m'],['Logistic case study · Claimant','30m'],['Logistic Regression · Python churn','44m']]},
{n:17,title:'Decision Tree',duration:119,lessons:[['Decision Tree concept','43m'],['Decision Tree · Gini & Python implementation','56m'],['Decision Tree case study · Mushroom','20m']]},
{n:18,title:'Random Forest',duration:98,lessons:[['Random Forest concept','30m'],['Random Forest mathematics','19m'],['Random Forest · Red wine Python case study','50m']]},
{n:19,title:'Boosting & Stacking',duration:62,lessons:[['AdaBoost','22m'],['Gradient Boosting','12m'],['Stacking Ensemble','28m']]},
{n:20,title:'K-Nearest Neighbours (KNN)',duration:54.383333333,lessons:[['KNN case study · Diabetic','24m'],['KNN concept · Python','31m']],assignment:'Assignment 4'},
{n:21,title:'Naive Bayes',duration:47.683333333,lessons:[['Naive Bayes','27m'],['Naive Bayes · Titanic Python case study','20m']],assignment:'Assignment 5'},
{n:22,title:'Unsupervised Learning · K-Means',duration:150,lessons:[['Unsupervised ML · Clustering','29m'],['K-Means algorithm','28m'],['K-Means · Python implementation','21m'],['Hierarchical clustering','19m'],['Hierarchical clustering · Customer segmentation','12m'],['PCA concept & case study','43m']],assignment:'Assignment 6'},
{n:23,title:'Model Evaluation & Tuning',duration:44.433333333,lessons:[['Cross-validation techniques','44m']]},
{n:24,title:'Natural Language Processing (NLP)',duration:123,lessons:[['NLP concepts · Tokenisation','30m'],['NLP · Lemmatization & stemming','28m'],['NLP case study · Stemming vs lemmatization','22m'],['TF-IDF NLP case study','30m'],['NLP · Naive Bayes email spam','15m']]},
{n:25,title:'Time-Series Forecasting',duration:205,lessons:[['Time-series concepts','38m'],['Time-series visualisation & preprocessing','41m'],['Time-series stationarity','38m'],['ACF & PACF','27m'],['ARIMA model','39m'],['SARIMA forecasting','23m']]},
{n:26,title:'Capstone Project · Cardiac Diagnosis',duration:63,lessons:[['Cardiac Diagnosis · Part 1','36m'],['Cardiac Diagnosis · Part 2','27m']],assignment:'Assignment 7'},
{n:27,title:'Model Deployment',duration:28.483333333,lessons:[['Model Deployment','28m']]}
];
function renderCourseProgress(){
 const cp=data.courseProgress||(data.courseProgress={});
 cp.completedLessons=Array.isArray(cp.completedLessons)?cp.completedLessons:[...seed.courseProgress.completedLessons];
 cp.completedAssignments=Array.isArray(cp.completedAssignments)?cp.completedAssignments:[];
 const done=new Set(cp.completedLessons),assignDone=new Set(cp.completedAssignments);
 let allLessons=0,doneLessons=0,remainingMinutes=0;
 const lessonMinutes=value=>{const m=String(value).match(/(\d+)m/),s=String(value).match(/(\d+)s/);return Number(m?.[1]||0)+Number(s?.[1]||0)/60};
 courseModules.forEach(m=>m.lessons.forEach((l,i)=>{allLessons++;if(done.has(m.n+'-'+i))doneLessons++;else remainingMinutes+=lessonMinutes(l[1])}));
 const assignments=courseModules.filter(m=>m.assignment);
 const assignmentDone=assignments.filter(m=>assignDone.has(String(m.n))).length;
 document.getElementById('courseModuleStats').textContent=doneLessons+' / '+allLessons+' lectures complete · '+assignmentDone+' / '+assignments.length+' assignments submitted';
 document.getElementById('courseRemaining').textContent='Approx. '+Math.floor(remainingMinutes/60)+'h '+Math.round(remainingMinutes%60)+'m of listed Modules 9–27 video time remaining · assignments additional';
 document.getElementById('courseModuleList').innerHTML=courseModules.map(m=>{
  const mdone=m.lessons.filter((l,i)=>done.has(m.n+'-'+i)).length;
  const formatDuration=value=>{let sec=Math.round(Number(value)*60),h=Math.floor(sec/3600),min=Math.floor(sec%3600/60),s=sec%60;return [h?h+'h':'',min?min+'m':'',s?s+'s':''].filter(Boolean).join(' ')};
  return '<article class="module-card"><div class="module-head"><div><span class="eyebrow">MODULE '+m.n+'</span><h4>'+esc(m.title)+'</h4><small>'+mdone+' / '+m.lessons.length+' lectures · '+esc(formatDuration(m.duration))+'</small></div><span class="module-count">'+Math.round(mdone/m.lessons.length*100)+'%</span></div><div class="module-lessons">'+m.lessons.map((l,i)=>'<label class="lesson-check"><input type="checkbox" data-course-lesson="'+m.n+'-'+i+'" '+(done.has(m.n+'-'+i)?'checked':'')+'><span>'+esc(l[0])+'</span><small>'+esc(l[1])+'</small></label>').join('')+'</div>'+(m.assignment?'<label class="assignment-check"><input type="checkbox" data-course-assignment="'+m.n+'" '+(assignDone.has(String(m.n))?'checked':'')+'><span>'+esc(m.assignment)+' · mark submitted</span></label>':'')+'</article>';
 }).join('');
}
function course(){let n=Math.min(2523,Math.max(0,Number(data.course.hours)*60+Number(data.course.minutes)));courseDone.textContent=mins(n);courseBar.style.width=n/2523*100+'%';courseHours.value=data.course.hours;courseMinutes.value=data.course.minutes;renderCourseProgress()}
courseForm.onsubmit=e=>{e.preventDefault();data.course.hours=Number(courseHours.value);data.course.minutes=Number(courseMinutes.value);if(data.course.hours>=42){data.course.hours=42;data.course.minutes=Math.min(3,data.course.minutes)}save()};
function reports(){let s=ws(),t=data.tasks.filter(x=>inWeek(x.date)),n=s.reduce((a,x)=>a+Number(x.duration),0);reportTime.textContent=(n/60).toFixed(1)+'h';reportSessions.textContent=s.length;reportTasks.textContent=(t.length?Math.round(t.filter(x=>x.done).length/t.length*100):0)+'%';let streak=0;for(let i=0;i<365;i++){if(data.sessions.some(x=>x.date===offset(-i)))streak++;else if(i)break}document.getElementById('streak').textContent=streak+' days';let by={};s.forEach(x=>by[x.category]=(by[x.category]||0)+Number(x.duration));weeklyReview.innerHTML='<p><b>Learning time:</b> '+mins(n)+' across '+s.length+' sessions.</p><p><b>Task completion:</b> '+t.filter(x=>x.done).length+' of '+t.length+' tasks complete.</p><p><b>Category breakdown:</b></p>'+Object.entries(by).map(x=>'<div><b>'+esc(x[0])+':</b> '+mins(x[1])+'</div>').join('')+'<p><b>Review:</b> What concrete output did you produce? What blocked progress? What is next?</p>'}
function settings(){dailyGoal.value=data.goal;timezone.value=data.settings.timezone;dailyReminder.checked=data.settings.dailyReminder;reminderTime.value=data.settings.reminderTime;weeklyReport.checked=data.settings.weeklyReport;reportDay.value=data.settings.reportDay;reportTimeSetting.value=data.settings.reportTime}
settingsForm.onsubmit=e=>{e.preventDefault();data.goal=Number(dailyGoal.value);data.settings={timezone:timezone.value,dailyReminder:dailyReminder.checked,reminderTime:reminderTime.value,weeklyReport:weeklyReport.checked,reportDay:reportDay.value,reportTime:reportTimeSetting.value};save();alert('Preferences saved. Your signed-in workspace is syncing. Reminder emails will be sent only when the reminder is enabled and server-side email delivery is ready.')};
function exportData(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='career-os-backup-'+today()+'.json';a.click();URL.revokeObjectURL(a.href)}
exportBtn.onclick=exportData;exportBtn2.onclick=exportData;
importFile.onchange=async e=>{try{let d=JSON.parse(await e.target.files[0].text());if(!d.tasks||!d.sessions)throw 0;data={...clone(seed),...d};save();alert('Backup imported.')}catch{alert('Invalid backup file.')}e.target.value=''};
resetBtn.onclick=()=>{if(confirm('Reset your Career OS data locally and in your signed-in cloud account? Export a backup first.')){data=clone(seed);save()}};
reportExport.onclick=()=>{let s=ws(),t=data.tasks.filter(x=>inWeek(x.date)),txt=['CAREER OS WEEKLY REPORT',new Date().toLocaleDateString(),'', 'Learning: '+mins(s.reduce((a,x)=>a+Number(x.duration),0)),'Sessions: '+s.length,'Tasks complete: '+t.filter(x=>x.done).length+'/'+t.length,'','SESSIONS',...s.map(x=>x.date+' | '+x.duration+' min | '+x.category+' | '+x.title+' '+x.notes),'','TASKS',...t.map(x=>(x.done?'[x] ':'[ ] ')+x.date+' | '+x.priority+' | '+x.title)].join('\n'),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/plain'}));a.download='career-os-weekly-report.txt';a.click();URL.revokeObjectURL(a.href)};
function render(){data.skills=migrateSkills(data.skills);data.projects=migrateProjects(data.projects);overview();planner();roadmap();skills();projects();course();reports();settings()}
todayLabel.textContent=new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).toUpperCase();render();initSupabase();
