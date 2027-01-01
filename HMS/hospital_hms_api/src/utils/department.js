const {transaction,handler,RequestError,validId,money} = require('./transaction');

function check(ok,message,status=400) {
  if (!ok) throw new RequestError(status,message);
}
function number(value,zero=false) {
  check((validId(value) || (zero && (value===0 || value==='0'))) && Number(value)<=2147483647,'Enter a valid whole number');
  return Number(value);
}
function text(value,length) {
  check(typeof value==='string' && value.trim() && value.trim().length<=length,'Check required fields and lengths');
  return value.trim();
}
function price(value) {
  check(money(value),'Enter an amount with up to two decimal places');
  return Number(value).toFixed(2);
}
function date(value) {
  check(typeof value==='string' && /^[1-9]\d{3}-\d\d-\d\d$/.test(value) && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString().slice(0,10)===value,'Invalid calendar date');
  return value;
}

function department(area) {
  const router=require('express').Router();
  function route(method,path,work) {
    router[method](path,handler(async(req,res)=>{
      const uid=req.user.user_id;
      const data=await transaction(async conn=>{
        const query=async(sql,args=[])=>(await conn.query(sql,args))[0];
        const one=async(sql,args)=>(await query(sql,args))[0];
        const settings=async()=>await one('SELECT warning_days,show_queue FROM department_preferences WHERE user_id=? AND area=?',[uid,area])
          || {warning_days:30,show_queue:1};
        return work({query,one,settings,uid,body:req.body||{},filters:req.query,params:req.params});
      });
      res.json({success:true,data:data??null});
    }));
  }
  route('get','/settings',({settings})=>settings());
  route('put','/settings',async({query,uid,body})=>{
    const days=number(body.warning_days);
    check(days<=365 && typeof body.show_queue==='boolean','Choose a reminder window of 1 to 365 days');
    const enabled=Number(body.show_queue);
    await query(`INSERT INTO department_preferences(user_id,area,warning_days,show_queue) VALUES(?,?,?,?)
      ON DUPLICATE KEY UPDATE warning_days=?,show_queue=?`,[uid,area,days,enabled,days,enabled]);
  });
  return {router,route};
}

module.exports={department,check,number,text,price,date};
