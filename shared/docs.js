// Shared by the server and the browser.
// Official document forms. The AI only supplies content; structure, minutes, points and the
// grade scale are computed here so every document follows the orders regardless of the model.
// ҚМЖ: ҚР БҒМ 2020-04-06 №130. БЖБ/ТЖБ: ҚР БҒМ 2008-03-18 №125 (өзгерістерімен).
export const lessonMinutes=v=>[35,40,45].includes(Number(v))?Number(v):45;
export const LIMITS={'БЖБ':{min:7,max:20,def:10,time:20},'ТЖБ':{min:20,max:30,def:25,time:40},'Аралық бағалау':{min:7,max:20,def:10,time:20}};
// Since 2026-09-01 grades 1–4 have no БЖБ/ТЖБ; interim assessment (аралық бағалау) replaces them in grades 2–4.
export function assessmentError(kind,grade){
 if((kind==='БЖБ'||kind==='ТЖБ')&&grade<5)return grade===1?'1-сыныпта жиынтық бағалау жүргізілмейді.':'2026 жылғы 1 қыркүйектен бастап 1–4-сыныптарда БЖБ/ТЖБ өткізілмейді. 2–4-сынып үшін «Аралық бағалау» түрін таңдаңыз.';
 if(kind==='Аралық бағалау'&&(grade<2||grade>4))return '«Аралық бағалау» тек 2–4-сыныптарға арналған. 5–11-сыныпта БЖБ немесе ТЖБ таңдаңыз.';
 return '';
}
// A term test has 30 marks from grade 6 on and 20 in the younger classes; a section test has 10.
export const defPoints=(kind,grade)=>kind==='ТЖБ'&&grade?(grade>5?30:20):LIMITS[kind].def;
export function maxPoints(kind,wanted,grade){const l=LIMITS[kind],n=Math.round(Number(wanted));return n>=l.min&&n<=l.max?n:defPoints(kind,grade)}
/** Minutes for the work: the term test of the primary classes takes the whole lesson. */
export const minutesOf=(kind,max)=>kind==='Аралық бағалау'&&max>15?40:LIMITS[kind].time;
// 0–39% → 2, 40–64% → 3, 65–84% → 4, 85–100% → 5. Integer maths avoids 0.65*20 float drift.
export function gradeScale(max){const at=p=>Math.ceil(p*max/100),a=at(40),b=at(65),c=at(85);return[{grade:2,from:0,to:a-1,pct:'0–39%'},{grade:3,from:a,to:b-1,pct:'40–64%'},{grade:4,from:b,to:c-1,pct:'65–84%'},{grade:5,from:c,to:max,pct:'85–100%'}]}
const T={
kk:{school:'(білім беру ұйымының атауы)',plan:'Қысқа мерзімді (сабақ) жоспар',subject:'Пән',section:'Бөлім',teacher:'Педагогтің Т.А.Ә.',date:'Күні',grade:'Сынып',present:'Қатысушылар саны',absent:'Қатыспағандар саны',topic:'Сабақтың тақырыбы',objectives:'Оқу бағдарламасына сәйкес оқыту мақсаттары',goals:'Сабақтың мақсаты',values:'Құндылықтарға баулу',flow:'САБАҚТЫҢ БАРЫСЫ',cols:['Сабақтың кезеңі / уақыт','Педагогтің әрекеті','Оқушының әрекеті','Бағалау','Ресурстар'],min:'мин',unset:'Мұғалім оқу бағдарламасынан нақтылайды',
 bzhb:'Бөлім бойынша жиынтық бағалау (БЖБ)',tzhb:'Тоқсандық жиынтық бағалау (ТЖБ)',interim:'Аралық бағалау',quarter:'Тоқсан',theme:'Тақырып',criteria:'Бағалау критерийі',time:'Орындау уақыты',max:'Ең жоғары балл',levels:'Ойлау дағдыларының деңгейі',spec:'Тапсырмалар сипаттамасы',task:'Тапсырма',num:'Тапсырма №',type:'Тапсырма түрі',obj:'Оқу мақсаты',points:'Балл',tasks:'Тапсырмалар',name:'Аты-жөні: ______________________  Сыныбы: ________  Күні: __________',scheme:'Балл қою кестесі',desc:'Дескриптор',total:'Барлығы',key:'Жауап кілті (мұғалімге)',answer:'Дұрыс жауап',scale:'Балды бағаға ауыстыру',mark:'Баға',range:'Балл аралығы',pct:'Пайыз'},
ru:{school:'(наименование организации образования)',plan:'Краткосрочный (поурочный) план',subject:'Предмет',section:'Раздел',teacher:'Ф.И.О. педагога',date:'Дата',grade:'Класс',present:'Количество присутствующих',absent:'Количество отсутствующих',topic:'Тема урока',objectives:'Цели обучения в соответствии с учебной программой',goals:'Цель урока',values:'Привитие ценностей',flow:'ХОД УРОКА',cols:['Этап урока / время','Действия педагога','Действия ученика','Оценивание','Ресурсы'],min:'мин',unset:'Педагог уточняет по учебной программе',
 bzhb:'Суммативное оценивание за раздел (СОР)',tzhb:'Суммативное оценивание за четверть (СОЧ)',interim:'Промежуточное оценивание',quarter:'Четверть',theme:'Тема',criteria:'Критерий оценивания',time:'Время выполнения',max:'Максимальный балл',levels:'Уровень мыслительных навыков',spec:'Характеристика заданий',task:'Задание',num:'№ задания',type:'Тип задания',obj:'Цель обучения',points:'Балл',tasks:'Задания',name:'Ф.И.: ______________________  Класс: ________  Дата: __________',scheme:'Схема выставления баллов',desc:'Дескриптор',total:'Итого',key:'Ключ (для учителя)',answer:'Правильный ответ',scale:'Перевод баллов в оценку',mark:'Оценка',range:'Диапазон баллов',pct:'Процент'},
en:{school:'(name of the school)',plan:'Short-term lesson plan',subject:'Subject',section:'Unit',teacher:'Teacher’s full name',date:'Date',grade:'Grade',present:'Number present',absent:'Number absent',topic:'Lesson title',objectives:'Learning objectives according to the curriculum',goals:'Lesson objectives',values:'Values',flow:'COURSE OF THE LESSON',cols:['Stage / time','Teacher’s actions','Students’ actions','Assessment','Resources'],min:'min',unset:'Teacher confirms from the curriculum',
 bzhb:'Summative assessment for the unit',tzhb:'Summative assessment for the term',interim:'Interim assessment',quarter:'Term',theme:'Topic',criteria:'Assessment criterion',time:'Duration',max:'Maximum mark',levels:'Level of thinking skills',spec:'Task specification',task:'Task',num:'Task №',type:'Task type',obj:'Learning objective',points:'Mark',tasks:'Tasks',name:'Name: ______________________  Class: ________  Date: __________',scheme:'Mark scheme',desc:'Descriptor',total:'Total',key:'Answer key (teacher only)',answer:'Correct answer',scale:'Mark to grade conversion',mark:'Grade',range:'Marks',pct:'Percent'}};
export const kindLabel=(k,lang)=>{const t=T[lang]||T.kk;return k==='БЖБ'?t.bzhb:k==='ТЖБ'?t.tzhb:t.interim};
const str=(v,n=6000)=>(Array.isArray(v)?v.map(x=>'• '+x).join('\n'):String(v??'')).trim().slice(0,n);
const cell=v=>str(v).replace(/\|/g,'／').replace(/\r?\n+/g,'<br>')||'—';
const table=(head,rows)=>[head,head.map(()=>'---'),...rows].map(r=>'| '+r.map(cell).join(' | ')+' |').join('\n');
// Label/value table without a heading row, as in the official form.
const passport=rows=>['|  |  |','| --- | --- |',...rows.map(r=>'| '+r.map(cell).join(' | ')+' |')].join('\n');
const list=v=>(Array.isArray(v)?v:v?[v]:[]).map(x=>str(x,600)).filter(Boolean);

// Scale integers so they add up to total exactly while every value stays ≥1.
export function fitSum(values,total){
 const v=values.map(x=>Math.max(1,Math.round(Number(x))||1));if(v.length>total)return null;
 const sum=()=>v.reduce((a,b)=>a+b,0);
 if(sum()!==total){const s=sum();for(let i=0;i<v.length;i++)v[i]=Math.max(1,Math.round(v[i]*total/s));}
 while(sum()!==total){const up=sum()<total,i=v.indexOf(Math.max(...v));v[i]+=up?1:-1}
 return v;
}
export function normalizeLesson(raw,total=45){
 const stages=(Array.isArray(raw?.stages)?raw.stages:[]).filter(s=>s&&str(s.teacher)&&str(s.student)).slice(0,12);
 if(stages.length<3)throw Error('Жоспардың кезеңдері толық емес');
 const minutes=fitSum(stages.map(s=>s.minutes),lessonMinutes(total));
 return{section:str(raw.section,300),goals:list(raw.goals),values:str(raw.values,600),stages:stages.map((s,i)=>({name:str(s.name,200),minutes:minutes[i],teacher:str(s.teacher),student:str(s.student),assessment:str(s.assessment),resources:str(s.resources)}))};
}
export function normalizeAssessment(raw,total){
 const tasks=(Array.isArray(raw?.tasks)?raw.tasks:[]).filter(t=>t&&str(t.text)).slice(0,12).map(t=>({text:str(t.text),type:str(t.type,120),objective:str(t.objective,500),criterion:str(t.criterion,500),level:str(t.level,120),answer:str(t.answer),...(t.topic!==undefined&&{topic:Number(t.topic),basis:str(t.basis,300)}),descriptors:(Array.isArray(t.descriptors)?t.descriptors:[]).filter(d=>d&&str(d.text)).map(d=>({text:str(d.text,500),points:d.points}))})).filter(t=>t.descriptors.length&&t.answer);
 if(tasks.length<2)throw Error('Тапсырмалар толық емес');
 const flat=tasks.flatMap(t=>t.descriptors),fit=fitSum(flat.map(d=>d.points),total);
 if(!fit)throw Error('Дескриптор саны балдан көп');
 flat.forEach((d,i)=>{d.points=fit[i]});
 for(const t of tasks)t.points=t.descriptors.reduce((a,d)=>a+d.points,0);
 return{section:str(raw.section,300),objectives:list(raw.objectives),tasks};
}
export function renderLesson(p,o){
 const t=T[o.lang]||T.kk;
 return[o.school||'______________________________\n'+t.school,'','# '+t.plan,'',t.subject+': '+o.subject,'',passport([
 [t.section,o.section||p.section||'______________________'],[t.teacher,o.teacher||'______________________'],[t.date,o.date||'______________________'],[t.grade,o.grade],[t.present,'______'],[t.absent,'______'],[t.topic,o.topic],[t.objectives,o.objective||t.unset],[t.goals,p.goals],[t.values,p.values]]),
 '','## '+t.flow,'',table(t.cols,p.stages.map(s=>[s.name+'\n'+s.minutes+' '+t.min,s.teacher,s.student,s.assessment,s.resources]))].join('\n');
}
// Room for the pupil's own answer: ruled lines, or an empty box where something is calculated or drawn.
const SPACE={kk:'Жауабы',ru:'Ответ',en:'Answer'},WORK=/есеп|задач|calculat|problem|график|сызба|чертёж|кескін/i;
export function answerSpace(x,lang){
 if(x.space)return x.space;
 if(/(^|\n)\s*(A|А)\)/.test(x.text)&&/(^|\n)\s*(B|Б|В)\)/.test(x.text))return `${SPACE[lang]||SPACE.kk}: ______________________________________`;
 const n=Math.max(1,Number(x.points)||1);
 return x.work||WORK.test(x.type)?`[[орын:${Math.min(12,3+n)}]]`:`[[жол:${Math.min(14,n===1?2:n*2)}]]`;
}
/** `o.pupil` leaves only what is handed out: the name, the tasks and the room for answers. */
export function renderAssessment(p,o){
 const t=T[o.lang]||T.kk,max=o.points,uniq=a=>[...new Set(a.filter(Boolean))];
 // Only the objectives that the tasks really test, when they are quoted from the given list.
 const tested=p.objectives.filter(x=>o.objective&&o.objective.split('\n').includes(x)),objectives=tested.length?tested:o.objective?[o.objective]:p.objectives.length?p.objectives:[t.unset];
 // Tasks made from a textbook name the topic of the book they belong to.
 const byTopic=p.tasks.every(x=>x.topic);
 const note=o.variant?`${{ru:'Вариант',en:'Variant'}[o.lang]||'Нұсқа'}: ${o.variant}`:'',head=o.pupil?['# '+kindLabel(o.kind,o.lang),'',[o.subject,`${t.grade}: ${o.grade}`,o.quarter&&`${t.quarter}: ${o.quarter}`,note].filter(Boolean).join('. '),'',t.name,'']:null;
 const out=head||['# '+kindLabel(o.kind,o.lang),'',passport([[t.subject,o.subject],[t.grade,o.grade],...(o.quarter?[[t.quarter,o.quarter]]:[]),[t.section,o.section||p.section||'______________________'],[t.theme,o.topic],[t.obj,objectives],[t.criteria,uniq(p.tasks.map(x=>x.criterion))],[t.levels,uniq(p.tasks.map(x=>x.level)).join('; ')],[t.time,minutesOf(o.kind,max)+' '+t.min],[t.max,max]]),
 '','## '+t.spec,'',table([t.num,...(byTopic?[t.theme]:[]),t.obj,t.levels,t.type,t.points],p.tasks.map((x,i)=>[i+1,...(byTopic?[x.topic]:[]),(tested.length?x.objective:o.objective||x.objective)||t.unset,x.level,x.type,x.points])),
 '','[[бет]]','','## '+t.tasks,'',...(note?[note,'']:[]),t.name,''];
 p.tasks.forEach((x,i)=>out.push(`### ${t.task} ${i+1} [${x.points}]`,'',x.text,'',answerSpace(x,o.lang),''));
 out.push(`${t.total}: ____ / ${max}`);
 if(o.pupil)return out.join('\n');
 out.push('','[[бет]]','','## '+t.scheme,'',table([t.criteria,t.num,t.desc,t.points],[...p.tasks.flatMap((x,i)=>x.descriptors.map((d,j)=>[j?'〃':x.criterion,i+1,d.text,d.points])),[t.total,' ',' ',max]]));
 out.push('','## '+t.key,'',table([t.num,t.answer],p.tasks.map((x,i)=>[i+1,x.answer])));
 // Grades 2–4 use a separate scheme, so the 5–11 conversion scale is not attached there.
 if(o.kind!=='Аралық бағалау')out.push('','## '+t.scale,'',table([t.range,t.pct,t.mark],gradeScale(max).map(g=>[g.from+'–'+g.to,g.pct,g.grade])));
 return out.join('\n');
}
/** A ready test of the programme in the same form: the topic of every task stands in the table, and the head lists exactly the topics that are tested. */
export function examPaper(e,o={}){
 const l=e.l,section=String(l.section||'').split('; ').join('\n'),tasks=e.tasks.map(t=>({...t,topic:t.topic||/^\*\*[^*:]+: ([^*]+?)\.\*\*/.exec(t.text)?.[1]||String(l.section||l.course)})),at=x=>{const i=String(l.topic||'').indexOf(x);return i<0?1e6:i};
 return renderAssessment({...e,tasks},{kind:e.kind,subject:l.course,grade:l.grade,topic:[...new Set(tasks.map(t=>t.topic))].sort((a,b)=>at(a)-at(b)),section,quarter:String(l.term),objective:e.objectives.join('\n'),lang:e.lang,points:e.max,variant:o.variant,pupil:o.pupil});
}
export function normalizeGame(raw){
 const s=(v,n=200)=>str(v,n);
 const questions=(Array.isArray(raw?.questions)?raw.questions:[]).map(q=>({q:s(q?.q,300),options:(Array.isArray(q?.options)?q.options:[]).map(x=>s(x,120)).filter(Boolean),answer:Number(q?.answer),why:s(q?.why,400)})).filter(q=>q.q&&q.options.length===4&&new Set(q.options).size===4&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<4).slice(0,40);
 const seen=[new Set(),new Set()];
 const pairs=(Array.isArray(raw?.pairs)?raw.pairs:[]).map(p=>[s(p?.[0],100),s(p?.[1],160)]).filter(p=>p[0]&&p[1]&&!seen[0].has(p[0])&&!seen[1].has(p[1])&&(seen[0].add(p[0]),seen[1].add(p[1]),true)).slice(0,20);
 if(questions.length<4||pairs.length<4)throw Error('Кемінде 4 сұрақ пен 4 жұп қажет');
 return{questions,pairs};
}

// Tests in the style of ҰБТ: one answer, several answers, matching. A question with a broken key is dropped.
export function normalizeTest(raw,n){
 const texts=(Array.isArray(raw?.texts)?raw.texts:[]).slice(0,4).map(t=>({title:str(t?.title,200),text:str(t?.text,5000)})).filter(t=>t.text);
 const questions=(Array.isArray(raw?.questions)?raw.questions:[]).map(q=>{
  const type=['one','many','match'].includes(q?.type)?q.type:'one',options=list(q?.options).slice(0,8),answers=(Array.isArray(q?.answers)?q.answers:[q?.answer]).map(Number),left=type==='match'?list(q?.left).slice(0,5):[],text=Number(q?.text)||0;
  const ok=str(q?.q)&&options.length>=3&&new Set(options).size===options.length&&answers.length&&answers.every(a=>Number.isInteger(a)&&a>=0&&a<options.length)&&(type==='one'?answers.length===1:type==='many'?new Set(answers).size===answers.length&&answers.length>=2&&answers.length<options.length:left.length>=2&&answers.length===left.length);
  return ok?{type,q:str(q.q,1500),options,answers,left,text:texts[text-1]?text:0,why:str(q.why,600)}:null}).filter(Boolean).slice(0,n);
 if(questions.length<Math.ceil(n*.8))throw Error('Дұрыс құрылған сұрақ аз');
 return{texts,questions:[...questions].sort((a,b)=>(a.text||99)-(b.text||99))};
}
