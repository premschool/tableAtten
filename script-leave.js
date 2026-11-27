
// ══ PTNTIME-SCHOOL — Leave & Substitute UI ══
var _leaveFile = null;
var _pendingDT, _historyDT, _unassignedDT, _subHistoryDT;

// ── LEAVE FORM ──
var _leaveSchedCache=null;
var _leaveDatePicker=null;

function initLeaveForm(){
  _leaveFile=null;
  document.getElementById('leaveFileArea').innerHTML='';
  document.getElementById('leaveSelectAll').checked=true;
  // Init ThaiDatePicker (lazy)
  if(!_leaveDatePicker){
    _leaveDatePicker=new ThaiDatePicker('leaveDateDisplay','leaveDate','leaveDatePopup',{
      onSelect:function(ceDate){ _loadLeavePeriods(); }
    });
  }
  // Set today
  _leaveDatePicker.setValue(new Date().toISOString().split('T')[0]);
}



function _loadLeavePeriods(){
  var dateVal=document.getElementById('leaveDate').value;
  if(!dateVal){ document.getElementById('leavePeriodCheckboxes').innerHTML='<div class="text-muted py-2"><i class="fas fa-info-circle me-1"></i>\u0e01\u0e23\u0e38\u0e13\u0e32\u0e40\u0e25\u0e37\u0e2d\u0e01\u0e27\u0e31\u0e19\u0e17\u0e35\u0e48</div>'; return; }

  var DAYS=['\u0e2d\u0e32\u0e17\u0e34\u0e15\u0e22\u0e4c','\u0e08\u0e31\u0e19\u0e17\u0e23\u0e4c','\u0e2d\u0e31\u0e07\u0e04\u0e32\u0e23','\u0e1e\u0e38\u0e18','\u0e1e\u0e24\u0e2b\u0e31\u0e2a\u0e1a\u0e14\u0e35','\u0e28\u0e38\u0e01\u0e23\u0e4c','\u0e40\u0e2a\u0e32\u0e23\u0e4c'];
  var dt=new Date(dateVal+'T00:00:00');
  var dow=dt.getDay();
  if(dow===0||dow===6){
    document.getElementById('leavePeriodCheckboxes').innerHTML='<div class="text-muted py-2"><i class="fas fa-umbrella-beach me-1"></i>\u0e27\u0e31\u0e19\u0e2b\u0e22\u0e38\u0e14 \u2014 \u0e44\u0e21\u0e48\u0e21\u0e35\u0e04\u0e32\u0e1a\u0e2a\u0e2d\u0e19</div>';
    return;
  }
  var dayName=DAYS[dow];

  var renderPeriods=function(schedData){
    var dayItems=schedData.filter(function(s){ return s.day_of_week===dayName; });
    var periodsInfo=(APP.periods||[]).filter(function(p){ return p.periodType!=='\u0e1e\u0e31\u0e01\u0e40\u0e17\u0e35\u0e48\u0e22\u0e07'; });
    var periodTimeMap={};
    periodsInfo.forEach(function(p){ periodTimeMap[String(p.periodNumber)]=p.periodTime||''; });

    dayItems.sort(function(a,b){ return Number(a.period)-Number(b.period); });

    var el=document.getElementById('leavePeriodCheckboxes');
    if(dayItems.length===0){
      el.innerHTML='<div class="text-muted py-2"><i class="fas fa-coffee me-1"></i>\u0e44\u0e21\u0e48\u0e21\u0e35\u0e04\u0e32\u0e1a\u0e2a\u0e2d\u0e19\u0e43\u0e19\u0e27\u0e31\u0e19'+dayName+'</div>';
      return;
    }
    var selectAll=document.getElementById('leaveSelectAll').checked;
    var html='<table class="table table-sm table-bordered mb-0"><thead><tr><th style="width:40px"></th><th style="width:50px">\u0e04\u0e32\u0e1a</th><th>\u0e40\u0e27\u0e25\u0e32</th><th>\u0e27\u0e34\u0e0a\u0e32</th><th>\u0e2b\u0e49\u0e2d\u0e07\u0e40\u0e23\u0e35\u0e22\u0e19</th><th>\u0e2b\u0e49\u0e2d\u0e07\u0e2a\u0e2d\u0e19</th></tr></thead><tbody>';
    dayItems.forEach(function(s){
      var pn=String(s.period);
      var checked=selectAll?' checked':'';
      html+='<tr><td class="text-center"><input type="checkbox" class="leave-period-cb" value="'+pn+'"'+checked+'></td>';
      html+='<td class="text-center fw-bold">'+pn+'</td>';
      html+='<td>'+_esc(periodTimeMap[pn]||'')+'</td>';
      html+='<td><strong>'+_esc(s.subject_code||'')+'</strong> '+_esc(s.subject_name||'')+'</td>';
      html+='<td>'+_esc(s.class_name||'')+'</td>';
      html+='<td>'+_esc(s.room||'')+'</td></tr>';
    });
    html+='</tbody></table>';
    el.innerHTML=html;
  };

  if(_leaveSchedCache){
    renderPeriods(_leaveSchedCache);
  } else {
    document.getElementById('leavePeriodCheckboxes').innerHTML='<div class="text-center py-2"><i class="fas fa-spinner fa-spin me-1"></i>\u0e01\u0e33\u0e25\u0e31\u0e07\u0e42\u0e2b\u0e25\u0e14\u0e15\u0e32\u0e23\u0e32\u0e07\u0e2a\u0e2d\u0e19...</div>';
    schoolApi.withSuccessHandler(function(r){
      _leaveSchedCache=r.data||[];
      renderPeriods(_leaveSchedCache);
    }).withFailureHandler(function(e){
      document.getElementById('leavePeriodCheckboxes').innerHTML='<div class="text-danger py-2">\u0e42\u0e2b\u0e25\u0e14\u0e02\u0e49\u0e2d\u0e21\u0e39\u0e25\u0e44\u0e21\u0e48\u0e2a\u0e33\u0e40\u0e23\u0e47\u0e08</div>';
    }).getTimetableByTeacher(APP.teacherId,APP.token);
  }
}

function _toggleAllLeavePeriods(checked){
  document.querySelectorAll('.leave-period-cb').forEach(function(cb){ cb.checked=checked; });
}

function handleLeaveDrop(e){
  e.preventDefault(); e.stopPropagation(); e.currentTarget.classList.remove('drag-over');
  var files=Array.from(e.dataTransfer.files);
  if(files.length>0) setLeaveFile(files[0]);
}
function handleLeaveFileSelect(input){
  if(input.files.length>0) setLeaveFile(input.files[0]);
  input.value='';
}
function setLeaveFile(file){
  _leaveFile=file;
  var sz=(file.size/1024/1024).toFixed(2);
  document.getElementById('leaveFileArea').innerHTML='<div class="file-item"><div class="file-info"><i class="fas fa-file me-2 text-primary"></i><div><div class="file-name">'+_esc(file.name)+' ('+sz+' MB)</div></div></div><div><button class="btn btn-xs btn-danger" onclick="removeLeaveFile()"><i class="fas fa-times"></i></button></div></div>';
}
function removeLeaveFile(){
  _leaveFile=null;
  document.getElementById('leaveFileArea').innerHTML='';
}

function doSubmitLeave(){
  var date=document.getElementById('leaveDate').value;
  if(!date) return Swal.fire('แจ้งเตือน','กรุณาเลือกวันที่','warning');
  var checks=document.querySelectorAll('.leave-period-cb:checked');
  if(checks.length===0) return Swal.fire('แจ้งเตือน','กรุณาเลือกคาบที่ลา','warning');
  var periods=[]; checks.forEach(function(c){ periods.push(c.value); });

  showLoading('กำลังส่งใบลา...');

  var afterUpload=function(fileInfo){
    schoolApi.withSuccessHandler(function(r){
      hideLoading();
      if(r.success){ Swal.fire({icon:'success',title:'ส่งใบลาสำเร็จ',text:r.message,timer:2000,showConfirmButton:false}); document.getElementById('leaveForm').reset(); initLeaveForm(); }
      else Swal.fire('ผิดพลาด',r.message,'error');
    }).withFailureHandler(function(e){ hideLoading(); Swal.fire('ผิดพลาด',e.message,'error'); }).submitLeave({
      leave_date:date,
      leave_type:document.getElementById('leaveType').value,
      periods:periods,
      reason:document.getElementById('leaveReason').value,
      attachment_file_id:fileInfo.fileId||'',
      attachment_url:fileInfo.fileUrl||'',
      attachment_name:fileInfo.fileName||''
    },APP.token);
  };

  if(_leaveFile){
    uploadLeaveFile(_leaveFile,function(info){ afterUpload(info); },function(err){ hideLoading(); Swal.fire('ผิดพลาด','อัปโหลดไฟล์ล้มเหลว: '+err,'error'); });
  } else { afterUpload({}); }
}

function uploadLeaveFile(file,onSuccess,onError){
  var reader=new FileReader();
  reader.onload=function(){
    var base64=reader.result.split(',')[1];
    schoolApi.withSuccessHandler(function(r){
      if(r.success) onSuccess(r);
      else onError(r.message||'Upload failed');
    }).withFailureHandler(function(e){ onError(e.message); }).uploadFileBase64(base64,file.name,file.type,APP.token);
  };
  reader.onerror=function(){ onError('File read error'); };
  reader.readAsDataURL(file);
}

// ── PENDING LEAVES ──
function loadPendingLeaves(){
  showLoading();
  schoolApi.withSuccessHandler(function(r){
    hideLoading();
    if(_pendingDT){_pendingDT.destroy();$('#pendingLeavesTable tbody').empty();}
    var rows=(r.data||[]).map(function(l,i){
      var periods=l.periods; if(typeof periods==='string') try{periods=JSON.parse(periods)}catch(e){}
      var pStr=Array.isArray(periods)?periods.join(', '):periods;
      var fileBtn=l.attachment_url?'<a href="'+l.attachment_url+'" target="_blank" class="btn btn-xs btn-outline"><i class="fas fa-paperclip"></i></a>':'-';
      var badge=l.status==='pending'?'badge-pending':l.status==='approved'?'badge-active':'badge-rejected';
      var statusText={pending:'รออนุมัติ',approved:'อนุมัติ',rejected:'ปฏิเสธ'}[l.status]||l.status;
      var actions=l.status==='pending'?
        '<button class="btn btn-success btn-xs me-1" onclick="doApproveLeave(\''+l.leave_id+'\')"><i class="fas fa-check"></i></button>'+
        '<button class="btn btn-danger btn-xs" onclick="doRejectLeave(\''+l.leave_id+'\')"><i class="fas fa-times"></i></button>':'-';
      return '<tr><td>'+(i+1)+'</td><td>'+_esc(l.teacher_name)+'</td><td>'+_toBE(l.leave_date)+'</td><td>'+_esc(l.leave_type)+'</td><td>'+pStr+'</td><td>'+_esc(l.reason||'-')+'</td><td>'+fileBtn+'</td><td><span class="badge-status '+badge+'">'+statusText+'</span></td><td>'+actions+'</td></tr>';
    }).join('');
    $('#pendingLeavesTable tbody').html(rows);
    _pendingDT=$('#pendingLeavesTable').DataTable({order:[[2,'desc']],pageLength:10,language:dtLang(),destroy:true});
  }).getAllLeaves(APP.token);
}

function doApproveLeave(id){
  Swal.fire({title:'อนุมัติใบลา?',icon:'question',showCancelButton:true,confirmButtonText:'อนุมัติ',cancelButtonText:'ยกเลิก'}).then(function(r){
    if(r.isConfirmed){ showLoading(); schoolApi.withSuccessHandler(function(r){ hideLoading(); if(r.success){ Swal.fire({icon:'success',title:'อนุมัติสำเร็จ',timer:1500,showConfirmButton:false}); loadPendingLeaves(); } else Swal.fire('ผิดพลาด',r.message,'error'); }).approveLeave(id,APP.token); }
  });
}
function doRejectLeave(id){
  Swal.fire({title:'ปฏิเสธใบลา?',input:'textarea',inputPlaceholder:'เหตุผล (ถ้ามี)',showCancelButton:true,confirmButtonText:'ปฏิเสธ',confirmButtonColor:'#ef4444',cancelButtonText:'ยกเลิก'}).then(function(r){
    if(r.isConfirmed){ showLoading(); schoolApi.withSuccessHandler(function(r){ hideLoading(); if(r.success){ Swal.fire({icon:'info',title:'ปฏิเสธแล้ว',timer:1500,showConfirmButton:false}); loadPendingLeaves(); } }).rejectLeave(id,r.value||'',APP.token); }
  });
}

// ── LEAVE HISTORY ──
function loadLeaveHistory(){
  showLoading();
  var isAdminView=APP.activeRole==='Admin'||APP.activeRole==='Director';
  var runner=schoolApi.withSuccessHandler(function(r){
    hideLoading();
    if(!r||!r.success){
      Swal.fire('โหลดประวัติการลาไม่สำเร็จ',(r&&r.message)||'กรุณาลองใหม่อีกครั้ง','error');
      return;
    }
    if(_historyDT){_historyDT.destroy();$('#leaveHistoryTable tbody').empty();}
    var rows=(r.data||[]).map(function(l,i){
      var periods=l.periods; if(typeof periods==='string') try{periods=JSON.parse(periods)}catch(e){}
      var pStr=Array.isArray(periods)?periods.join(', '):periods;
      var badge=l.status==='pending'?'badge-pending':l.status==='approved'?'badge-active':'badge-rejected';
      var statusText={pending:'รออนุมัติ',approved:'อนุมัติ',rejected:'ปฏิเสธ'}[l.status]||l.status;
      var actions=!isAdminView&&l.status==='pending'?'<button class="btn btn-primary btn-xs me-1" onclick="doEditLeave(\''+l.leave_id+'\',\''+l.leave_date+'\',\''+_esc(l.leave_type)+'\',\''+pStr+'\',\''+_esc(l.reason||'').replace(/'/g,'\\\'')+'\')"><i class="fas fa-edit"></i></button><button class="btn btn-danger btn-xs" onclick="doCancelLeave(\''+l.leave_id+'\')"><i class="fas fa-times"></i></button>':'-';
      return '<tr><td>'+(i+1)+'</td><td>'+_esc(l.teacher_name||l.teacher_id||'-')+'</td><td>'+_toBE(l.leave_date)+'</td><td>'+_esc(l.leave_type)+'</td><td>'+pStr+'</td><td>'+_esc(l.reason||'-')+'</td><td><span class="badge-status '+badge+'">'+statusText+'</span></td><td>'+_esc(l.approved_by||'-')+'</td><td>'+_toBE(l.approved_at)+'</td><td>'+actions+'</td></tr>';
    }).join('');
    $('#leaveHistoryTable tbody').html(rows);
    _historyDT=$('#leaveHistoryTable').DataTable({order:[[2,'desc']],pageLength:10,language:dtLang(),destroy:true});
  }).withFailureHandler(function(e){
    hideLoading();
    Swal.fire('โหลดประวัติการลาไม่สำเร็จ',(e&&e.message)||String(e),'error');
  });
  if(isAdminView) runner.getAllLeaves(APP.token);
  else runner.getMyLeaves(APP.token);
}

function doCancelLeave(leaveId){
  Swal.fire({title:'ยกเลิกใบลา?',text:'คุณต้องการยกเลิกใบลานี้หรือไม่?',icon:'warning',showCancelButton:true,confirmButtonText:'ยกเลิกใบลา',confirmButtonColor:'#ef4444',cancelButtonText:'ไม่'}).then(function(r){
    if(r.isConfirmed){
      showLoading('กำลังยกเลิก...');
      schoolApi.withSuccessHandler(function(res){
        hideLoading();
        if(res.success){ Swal.fire({icon:'success',title:'ยกเลิกใบลาสำเร็จ',timer:1500,showConfirmButton:false}); loadLeaveHistory(); }
        else Swal.fire('ผิดพลาด',res.message,'error');
      }).withFailureHandler(function(e){ hideLoading(); Swal.fire('ผิดพลาด',e.message,'error'); }).cancelLeave(leaveId,APP.token);
    }
  });
}

function doEditLeave(leaveId,leaveDate,leaveType,periodsStr,reason){
  Swal.fire({
    title:'<i class="fas fa-edit me-2"></i>แก้ไขใบลา',
    html:'<div style="text-align:left;font-size:.85rem">'+
      '<label class="form-label">ประเภทการลา</label>'+
      '<select id="swalLeaveType" class="form-select mb-2"><option value="ลาป่วย">ลาป่วย</option><option value="ลากิจ">ลากิจ</option><option value="ลาคลอด">ลาคลอด</option><option value="ลาพักร้อน">ลาพักร้อน</option><option value="อื่นๆ">อื่นๆ</option></select>'+
      '<label class="form-label">เหตุผล</label>'+
      '<textarea id="swalLeaveReason" class="form-control" rows="2"></textarea>'+
      '</div>',
    showCancelButton:true,confirmButtonText:'<i class="fas fa-save me-1"></i>บันทึก',cancelButtonText:'ยกเลิก',
    didOpen:function(){
      document.getElementById('swalLeaveType').value=leaveType;
      document.getElementById('swalLeaveReason').value=reason;
    },
    preConfirm:function(){
      return {
        leave_type:document.getElementById('swalLeaveType').value,
        reason:document.getElementById('swalLeaveReason').value
      };
    }
  }).then(function(r){
    if(r.isConfirmed){
      showLoading('กำลังบันทึก...');
      schoolApi.withSuccessHandler(function(res){
        hideLoading();
        if(res.success){ Swal.fire({icon:'success',title:'แก้ไขสำเร็จ',timer:1500,showConfirmButton:false}); loadLeaveHistory(); }
        else Swal.fire('ผิดพลาด',res.message,'error');
      }).withFailureHandler(function(e){ hideLoading(); Swal.fire('ผิดพลาด',e.message,'error'); }).updateLeave(leaveId,r.value,APP.token);
    }
  });
}

// ── UNASSIGNED SLOTS ──
function loadUnassignedSlots(){
  showLoading();
  schoolApi.withSuccessHandler(function(r){
    hideLoading();
    if(_unassignedDT){_unassignedDT.destroy();$('#unassignedTable tbody').empty();}
    var rows=(r.data||[]).map(function(s,i){
      return '<tr><td>'+(i+1)+'</td><td>'+_esc(s.teacher_name)+'</td><td>'+_toBE(s.leave_date)+'</td><td>'+s.period+'</td><td>'+_esc(s.class_name||'-')+'</td><td>'+_esc(s.subject||'-')+'</td>'+
      '<td><button class="btn btn-primary btn-xs" onclick="openAssignModal(\''+s.leave_id+'\',\''+s.leave_date+'\',\''+s.period+'\',\''+s.teacher_id+'\',\''+_esc(s.teacher_name)+'\',\''+_esc(s.class_name||'')+'\',\''+_esc(s.subject||'')+'\')"><i class="fas fa-user-plus me-1"></i>จัด</button></td></tr>';
    }).join('');
    $('#unassignedTable tbody').html(rows);
    var badge=document.getElementById('unassignedBadge');
    if(r.data&&r.data.length>0){ badge.textContent=r.data.length; badge.style.display=''; } else badge.style.display='none';
    _unassignedDT=$('#unassignedTable').DataTable({order:[[2,'asc']],pageLength:10,language:dtLang(),destroy:true});
  }).getUnassignedSlots(APP.token);
}

function openAssignModal(leaveId,date,period,origTeacher,origName,className,subject){
  document.getElementById('assignLeaveId').value=leaveId;
  document.getElementById('assignDate').value=date;
  document.getElementById('assignPeriod').value=period;
  document.getElementById('assignOrigTeacher').value=origTeacher;
  document.getElementById('assignClassName').value=className;
  document.getElementById('assignSubject').value=subject;
  document.getElementById('assignSlotInfo').innerHTML='<b>ครู:</b> '+_esc(origName)+' | <b>วันที่:</b> '+date+' | <b>คาบ:</b> '+period+'<br><b>ชั้น:</b> '+_esc(className)+' | <b>วิชา:</b> '+_esc(subject);
  document.getElementById('availableTeachersList').innerHTML='<div class="text-center py-3"><i class="fas fa-spinner fa-spin"></i> กำลังค้นหาครูที่ว่าง...</div>';
  bootstrap.Modal.getOrCreateInstance(document.getElementById('assignModal')).show();
  schoolApi.withSuccessHandler(function(r){
    var list=r.data||[];
    if(list.length===0){ document.getElementById('availableTeachersList').innerHTML='<div class="text-muted text-center py-3">ไม่พบครูที่ว่าง</div>'; return; }
    document.getElementById('availableTeachersList').innerHTML=list.map(function(t){
      return '<div class="file-item mb-2"><div class="file-info"><div><div class="file-name">'+_esc(t.name)+'</div><div class="text-muted" style="font-size:.72rem">'+_esc(t.department||'-')+' | สอนแทนสัปดาห์นี้: '+t.substitute_count+' คาบ</div></div></div>'+
      '<button class="btn btn-primary btn-xs" onclick="doAssignSubstitute(\''+t.teacher_id+'\')"><i class="fas fa-check me-1"></i>เลือก</button></div>';
    }).join('');
  }).findAvailableTeachers(date,period,APP.token);
}

function doAssignSubstitute(subTeacherId){
  showLoading('กำลังจัดสอนแทน...');
  schoolApi.withSuccessHandler(function(r){
    hideLoading();
    if(r.success){
      bootstrap.Modal.getInstance(document.getElementById('assignModal')).hide();
      Swal.fire({icon:'success',title:'จัดครูสอนแทนสำเร็จ',timer:2000,showConfirmButton:false});
      loadUnassignedSlots();
    } else Swal.fire('ผิดพลาด',r.message,'error');
  }).assignSubstitute({
    leave_id:document.getElementById('assignLeaveId').value,
    original_teacher_id:document.getElementById('assignOrigTeacher').value,
    substitute_teacher_id:subTeacherId,
    schedule_date:document.getElementById('assignDate').value,
    period:document.getElementById('assignPeriod').value,
    class_name:document.getElementById('assignClassName').value,
    subject:document.getElementById('assignSubject').value
  },APP.token);
}

// ── SUBSTITUTE HISTORY ──
window._substituteHistoryRows=[];
function loadSubstituteHistory(){
  showLoading();
  var isAdmin=APP.activeRole&&(APP.activeRole==='Admin'||APP.activeRole==='Scheduler'||APP.activeRole==='Director');
  var fn=isAdmin?'getAllAssignments':'getMySubstituteAssignments';
  schoolApi.withSuccessHandler(function(r){
    hideLoading();
    if(!r||!r.success){ Swal.fire('โหลดประวัติไม่สำเร็จ',(r&&r.message)||'กรุณาลองใหม่อีกครั้ง','error'); return; }
    window._substituteHistoryRows=r.data||[];
    if(_subHistoryDT){_subHistoryDT.destroy();$('#substituteHistoryTable tbody').empty();}
    var rows=(r.data||[]).map(function(a,i){
      var badge=a.status==='assigned'?'badge-info':a.status==='completed'?'badge-active':'badge-rejected';
      var statusText={assigned:'จัดแล้ว',completed:'เสร็จสิ้น',cancelled:'ยกเลิก'}[a.status]||a.status;
      var actions='';
      if(isAdmin && a.status==='assigned'){
        actions='<button class="btn btn-primary btn-xs me-1" onclick="doEditAssignment(\''+a.assignment_id+'\',\''+a.schedule_date+'\',\''+a.period+'\')"><i class="fas fa-edit"></i></button><button class="btn btn-danger btn-xs" onclick="doCancelAssignment(\''+a.assignment_id+'\')"><i class="fas fa-times"></i></button>';
      } else { actions='-'; }
      return '<tr><td>'+(i+1)+'</td><td>'+_toBE(a.schedule_date)+'</td><td>'+a.period+'</td><td>'+_esc(a.class_name||'-')+'</td><td>'+_esc(a.subject||'-')+'</td><td>'+_esc(a.original_teacher_name||a.original_teacher_id)+'</td><td>'+_esc(a.substitute_teacher_name||a.substitute_teacher_id)+'</td><td><span class="badge-status '+badge+'">'+statusText+'</span></td><td>'+actions+'</td></tr>';
    }).join('');
    $('#substituteHistoryTable tbody').html(rows);
    _subHistoryDT=$('#substituteHistoryTable').DataTable({order:[[1,'desc']],pageLength:10,language:dtLang(),destroy:true});
  })[fn](APP.token);
}

function _substituteHistoryStatus(status){
  return {assigned:'จัดแล้ว',completed:'เสร็จสิ้น',cancelled:'ยกเลิก'}[status]||status||'-';
}
function _csvValue(value){
  var text=String(value==null?'':value);
  if(/^[=+@\-]/.test(text)) text="'"+text;
  return '"'+text.replace(/"/g,'""')+'"';
}
function downloadSubstituteHistoryCsv(){
  var rows=window._substituteHistoryRows||[];
  if(!rows.length) return Swal.fire('ไม่มีข้อมูล','ยังไม่มีประวัติสอนแทนให้ดาวน์โหลด','info');
  var matrix=[['วันที่','คาบ','ชั้น','วิชา','ครูผู้ลา','ครูผู้แทน','สถานะ']];
  rows.forEach(function(a){
    matrix.push([a.schedule_date||'',a.period||'',a.class_name||'',a.subject||'',a.original_teacher_name||a.original_teacher_id||'',a.substitute_teacher_name||a.substitute_teacher_id||'',_substituteHistoryStatus(a.status)]);
  });
  var csv='\uFEFF'+matrix.map(function(row){return row.map(_csvValue).join(',');}).join('\r\n');
  var blob=new Blob([csv],{type:'text/csv;charset=utf-8'});
  var url=URL.createObjectURL(blob);
  var link=document.createElement('a');
  link.href=url;
  link.download='ประวัติสอนแทน_'+(APP.teacherId||'ทั้งหมด')+'.csv';
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(function(){URL.revokeObjectURL(url);},1000);
}
function printSubstituteHistory(){
  var rows=(window._substituteHistoryRows||[]).slice();
  if(!rows.length) return Swal.fire('ไม่มีข้อมูล','ยังไม่มีประวัติสอนแทนให้พิมพ์','info');
  rows.sort(function(a,b){
    var dateCompare=String(b.schedule_date||'').localeCompare(String(a.schedule_date||''));
    return dateCompare||Number(a.period||0)-Number(b.period||0);
  });
  var body=rows.map(function(a,i){
    return '<tr><td>'+(i+1)+'</td><td>'+_toBE(a.schedule_date)+'</td><td>'+_esc(a.period||'-')+'</td><td>'+_esc(a.class_name||'-')+'</td><td>'+_esc(a.subject||'-')+'</td><td>'+_esc(a.original_teacher_name||a.original_teacher_id||'-')+'</td><td>'+_esc(a.substitute_teacher_name||a.substitute_teacher_id||'-')+'</td><td>'+_esc(_substituteHistoryStatus(a.status))+'</td></tr>';
  }).join('');
  var title='ประวัติสอนแทน';
  var html='<!doctype html><html lang="th"><head><meta charset="utf-8"><title>'+title+'</title><style>@page{size:A4 a4 landscape;margin:20mm}body{font-family:"TH Sarabun New",Tahoma,sans-serif;color:#111;font-size:28px}h1{text-align:center;font-size:28px;margin:0 0 20px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #333;padding:5px;text-align:left}th{text-align:center;background:#eee}td:first-child,td:nth-child(3){text-align:center}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}</style></head><body><h1>'+title+'</h1><table><thead><tr><th>#</th><th>วันที่</th><th>คาบ</th><th>ชั้น</th><th>วิชา</th><th>ครู (ลา)</th><th>ครู (แทน)</th><th>สถานะ</th></tr></thead><tbody>'+body+'</tbody></table></body></html>';
  var win=window.open('','_blank');
  if(!win) return Swal.fire('เปิดหน้าพิมพ์ไม่ได้','กรุณาอนุญาต Pop-up แล้วลองอีกครั้ง','warning');
  win.document.open(); win.document.write(html); win.document.close(); win.focus();
  setTimeout(function(){win.print();},300);
}

function doCancelAssignment(assignmentId){
  Swal.fire({title:'ยกเลิกการจัดสอนแทน?',text:'ต้องการยกเลิกการจัดสอนแทนนี้หรือไม่?',icon:'warning',showCancelButton:true,confirmButtonText:'ยกเลิกสอนแทน',confirmButtonColor:'#ef4444',cancelButtonText:'ไม่'}).then(function(r){
    if(r.isConfirmed){
      showLoading('กำลังยกเลิก...');
      schoolApi.withSuccessHandler(function(res){
        hideLoading();
        if(res.success){ Swal.fire({icon:'success',title:'ยกเลิกสำเร็จ',timer:1500,showConfirmButton:false}); loadSubstituteHistory(); }
        else Swal.fire('ผิดพลาด',res.message,'error');
      }).withFailureHandler(function(e){ hideLoading(); Swal.fire('ผิดพลาด',e.message,'error'); }).cancelAssignment(assignmentId,APP.token);
    }
  });
}

function doEditAssignment(assignmentId,schedDate,period){
  document.getElementById('availableTeachersList').innerHTML='<div class="text-center py-3"><i class="fas fa-spinner fa-spin"></i> กำลังค้นหาครูที่ว่าง...</div>';
  document.getElementById('assignSlotInfo').innerHTML='<b>แก้ไขครูสอนแทน</b> | <b>วันที่:</b> '+schedDate+' | <b>คาบ:</b> '+period;
  window._editAssignmentId=assignmentId;
  bootstrap.Modal.getOrCreateInstance(document.getElementById('assignModal')).show();
  schoolApi.withSuccessHandler(function(r){
    var list=r.data||[];
    if(list.length===0){ document.getElementById('availableTeachersList').innerHTML='<div class="text-muted text-center py-3">ไม่พบครูที่ว่าง</div>'; return; }
    document.getElementById('availableTeachersList').innerHTML=list.map(function(t){
      return '<div class="file-item mb-2"><div class="file-info"><div><div class="file-name">'+_esc(t.name)+'</div><div class="text-muted" style="font-size:.72rem">'+_esc(t.department||'-')+' | สอนแทนสัปดาห์นี้: '+t.substitute_count+' คาบ</div></div></div>'+
      '<button class="btn btn-primary btn-xs" onclick="doSaveEditAssignment(\''+t.teacher_id+'\')"><i class="fas fa-check me-1"></i>เลือก</button></div>';
    }).join('');
  }).findAvailableTeachers(schedDate,period,APP.token);
}

function doSaveEditAssignment(newSubTeacherId){
  var assignmentId=window._editAssignmentId;
  if(!assignmentId) return;
  showLoading('กำลังบันทึก...');
  schoolApi.withSuccessHandler(function(res){
    hideLoading();
    bootstrap.Modal.getInstance(document.getElementById('assignModal')).hide();
    if(res.success){ Swal.fire({icon:'success',title:'แก้ไขสำเร็จ',timer:1500,showConfirmButton:false}); loadSubstituteHistory(); }
    else Swal.fire('ผิดพลาด',res.message,'error');
  }).withFailureHandler(function(e){ hideLoading(); Swal.fire('ผิดพลาด',e.message,'error'); }).updateAssignmentTeacher(assignmentId,newSubTeacherId,APP.token);
}

// ── SUBSTITUTE ASSIGNMENT DOCUMENT ──
window._substituteAssignmentDocHtml='';
function initSubstituteAssignmentDocument(){
  _setSubstituteDocumentActionsVisible(!!window._substituteAssignmentDocHtml);
  var input=document.getElementById('substituteDocDate');
  if(!input.value){
    var now=new Date();
    input.value=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
  }
}
function _isSubstituteDocumentAdmin(){
  return APP.activeRole === 'Admin';
}
function saveSubstituteAssignmentDocumentToDrive(){
  if(!_isSubstituteDocumentAdmin()) return Swal.fire('ไม่มีสิทธิ์','เฉพาะ Admin เท่านั้นที่บันทึก PDF ลง Google Drive ได้','warning');
  return downloadSubstituteAssignmentDocument({saveToDrive:true});
}
// Only reveal document actions once a non-empty document has been built.
function _setSubstituteDocumentActionsVisible(visible){
  ['substituteDocPrintBtn'].forEach(function(id){
    var button=document.getElementById(id);
    if(!button) return;
    button.hidden=!visible;
    button.disabled=!visible;
    // Inline display also overrides .btn rules in existing stylesheets.
    button.style.display=visible ? 'inline-flex' : 'none';
  });
  var save=document.getElementById('substituteDocDriveSaveBtn');
  var allowed=visible && _isSubstituteDocumentAdmin();
  if(save){save.hidden=!allowed;save.style.display=allowed?'inline-flex':'none';save.disabled=!allowed || _substitutePdfBusy;}
  var retry=document.getElementById('substituteDriveRetry');
  if(retry && !_isSubstituteDocumentAdmin()){retry.hidden=true;retry.style.display='none';}
}
var _substituteDocumentRequest=0;
function clearSubstituteAssignmentDocumentPreview(){
  _substituteDocumentRequest++;
  _setSubstituteDriveStatus('');
  window._substituteAssignmentDocHtml='';
  _clearSubstitutePdfResult();
  document.getElementById('substituteAssignmentDocumentPreview').hidden=true;
  _setSubstituteDocumentActionsVisible(false);
}
function loadSubstituteAssignmentDocument(){
  if(_substitutePdfBusy) return;
  var date=document.getElementById('substituteDocDate').value;
  if(!date) return Swal.fire('แจ้งเตือน','กรุณาเลือกวันที่ลา','warning');
  clearSubstituteAssignmentDocumentPreview();
  var requestId=_substituteDocumentRequest;
  showLoading('กำลังจัดทำใบมอบหมาย...');
  schoolApi.withSuccessHandler(function(r){
    if(requestId!==_substituteDocumentRequest) return;
    hideLoading();
    if(!r||!r.success){
      Swal.fire('โหลดข้อมูลไม่สำเร็จ',(r&&r.message)||'กรุณาลองใหม่อีกครั้ง','error');
      return;
    }
    var assignments=(r.data||[]).filter(function(a){
      return String(a.schedule_date||'').slice(0,10)===date&&a.status!=='cancelled';
    });
    if(!assignments.length){
      window._substituteAssignmentDocHtml='';
      document.getElementById('substituteAssignmentDocumentPreview').hidden=true;
      _setSubstituteDocumentActionsVisible(false);
      document.getElementById('substituteDocMessage').textContent='ไม่พบรายการสอนแทนในวันที่ '+_toBE(date);
      return;
    }
    window._substituteAssignmentDocHtml=_buildSubstituteAssignmentDocumentHtml(date,assignments);
    var frame=document.getElementById('substituteAssignmentDocumentPreview');
    frame.srcdoc=window._substituteAssignmentDocHtml;
    frame.hidden=false;
    _setSubstituteDocumentActionsVisible(true);
    document.getElementById('substituteDocMessage').textContent='พบ '+assignments.length+' รายการสอนแทน สำหรับวันที่ '+_toBE(date);
    _setSubstituteDriveStatus('');
  }).withFailureHandler(function(e){
    if(requestId!==_substituteDocumentRequest) return;
    hideLoading();
    Swal.fire('โหลดข้อมูลไม่สำเร็จ',(e&&e.message)||String(e),'error');
  }).getAllAssignments(APP.token);
}
function _buildSubstituteAssignmentDocumentHtml(date,assignments){
  var groups=[],byTeacher={};
  assignments.forEach(function(a){
    var key=String(a.original_teacher_id||a.original_teacher_name||'unknown');
    if(!byTeacher[key]){
      byTeacher[key]={name:a.original_teacher_name||a.original_teacher_id||'-',rows:[]};
      groups.push(byTeacher[key]);
    }
    byTeacher[key].rows.push(a);
  });
  var sections=groups.map(function(group){
    group.rows.sort(function(a,b){ return Number(a.period||0)-Number(b.period||0); });
    var rows=group.rows.map(function(a){
      return '<tr><td class="period">'+_esc(a.period||'-')+'</td><td>'+_esc(a.class_name||'-')+'</td><td>'+_esc(a.subject||'-')+'</td><td>'+_esc(a.substitute_teacher_name||a.substitute_teacher_id||'-')+'</td></tr>';
    }).join('');
    return '<section class="teacher-block"><h2>ครูผู้ขอลา: '+_esc(group.name)+'</h2><table><thead><tr><th>คาบที่</th><th>ชั้นเรียน</th><th>รายวิชา</th><th>ครูผู้เข้าสอนแทน</th></tr></thead><tbody>'+rows+'</tbody></table></section>';
  }).join('');
  return '<!doctype html><html lang="th"><head><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;700&display=swap"><title>ใบมอบหมายงานสอนแทน '+_esc(date)+'</title><style>'+
    '@page{size:A4 portrait;margin:15mm 14mm}*{box-sizing:border-box}body{font-family: "Sarabun", "TH Sarabun New", Tahoma, sans-serif; color:#111;font-size:22px;margin:0}h1{text-align:center;font-size:22px;margin:0 0 5px} .leave-date{text-align:center;font-size:22px;margin:0 0 22px}.teacher-block{margin:0 0 18px;break-inside:avoid;page-break-inside:avoid}h2{font-size:22px;margin:0 0 7px}table{width:100%;border-collapse:collapse;table-layout:fixed}th,td{border:1px solid #333;padding:7px 6px;text-align:left;vertical-align:top;overflow-wrap:anywhere}th{background:#f1f3f5;text-align:center;font-weight:700}.period{text-align:center;width:12%}th:nth-child(2){width:18%}th:nth-child(3){width:32%}th:nth-child(4){width:38%}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}@media screen{body{padding:18px;max-width:210mm;margin:0 auto}.teacher-block{margin-bottom:22px}}'+
    '</style></head><body><h2>ใบมอบหมายงานสอนแทน โรงเรียนเปรมติณสูลานนท์</h2><p class="leave-date">วันที่ลา '+_toBE(date)+'</p>'+sections+'</body></html>';
}
function printSubstituteAssignmentDocument(){
  if(!window._substituteAssignmentDocHtml) return;
  var win=window.open('','_blank');
  if(!win) return Swal.fire('เปิดหน้าพิมพ์ไม่ได้','กรุณาอนุญาต Pop-up แล้วกดพิมพ์อีกครั้ง','warning');
  win.document.open();
  win.document.write(window._substituteAssignmentDocHtml);
  win.document.close();
  win.focus();
  setTimeout(function(){ win.print(); },300);
}

// Keep the Blob URL alive so opening/saving is a direct user gesture in GAS's iframe.
var _substitutePdfResult = null;
var _substitutePdfBusy = false;
function _clearSubstitutePdfResult(){
  if (_substitutePdfResult) URL.revokeObjectURL(_substitutePdfResult.url);
  _substitutePdfResult = null;
  var panel = document.getElementById('substitutePdfActions');
  if (panel) panel.hidden = true;
  ['substitutePdfOpen'].forEach(function(id){
    var a=document.getElementById(id); if(a) a.removeAttribute('href');
  });
}
async function shareSubstituteAssignmentPdf(){
  if (!_substitutePdfResult) return;
  try {
    await navigator.share({files:[_substitutePdfResult.file], title:'ใบมอบหมายงานสอนแทน'});
  } catch(e) {
    if(e.name !== 'AbortError') Swal.fire('แชร์ไม่ได้','แตะเปิด PDF แล้วใช้เมนูแชร์หรือบันทึกของเบราว์เซอร์','info');
  }
}

// Scoped styles: never copy global body/table rules into the application.
var _substitutePdfCss = `
.ptn-pdf-page { all:initial; display:block; box-sizing:border-box; width:794px; height:1122px;
 padding:53px 53px; margin:0; background:#fff; color:#111; font:22px/1.4 "Sarabun",Tahoma,sans-serif; }
.ptn-pdf-page * { box-sizing:border-box; font-family:inherit; letter-spacing:normal; }
.ptn-pdf-page h2 { display:block; color:#111; font-size:22px; font-weight:700; line-height:1.4; margin:0 0 7px; padding:0; }
.ptn-pdf-page > div > h2 { text-align:center; font-size:24px; }
.ptn-pdf-page .leave-date { display:block; text-align:center; font-size:22px; line-height:1.4; margin:0 0 22px; }
.ptn-pdf-page .teacher-block { display:block; margin:0 0 18px; padding:0; }
.ptn-pdf-page table { display:table; width:100%; border-collapse:collapse; table-layout:fixed; margin:0; font-size:22px; line-height:1.4; color:#111; }
.ptn-pdf-page thead { display:table-header-group; }
.ptn-pdf-page tbody { display:table-row-group; }
.ptn-pdf-page tr { display:table-row; }
.ptn-pdf-page th,.ptn-pdf-page td { display:table-cell; border:1px solid #333; padding:7px 6px;
 text-align:left; vertical-align:top; overflow-wrap:anywhere; font-size:22px; line-height:1.4; color:#111; }
.ptn-pdf-page th { background:#f1f3f5; text-align:center; font-weight:700; }
.ptn-pdf-page th:first-child { width:12%; }
.ptn-pdf-page th:nth-child(2) { width:18%; }
.ptn-pdf-page th:nth-child(3) { width:32%; }
.ptn-pdf-page th:nth-child(4) { width:38%; }
.ptn-pdf-page .period { text-align:center; }
`;

// Measure real rows at desktop width; repeat table headings on continuation pages.
function _paginateSubstitutePdf(parsed, host){
  var pages=[], page, body;
  function newPage(){
    page=document.createElement('div'); page.className='ptn-pdf-page';
    body=document.createElement('div'); page.appendChild(body); host.appendChild(page);
    Array.from(parsed.body.children).filter(function(n){return !n.classList.contains('teacher-block');})
      .forEach(function(n){body.appendChild(n.cloneNode(true));});
    pages.push(page);
  }
  function fits(){return body.getBoundingClientRect().height <= 1014;}
  function shell(section){
    var block=section.cloneNode(true); block.querySelector('tbody').innerHTML='';
    body.appendChild(block); return block;
  }
  newPage();
  parsed.querySelectorAll('.teacher-block').forEach(function(section){
    var block=shell(section), count=0;
    Array.from(section.querySelectorAll('tbody tr')).forEach(function(row){
      var copy=row.cloneNode(true); block.querySelector('tbody').appendChild(copy);
      if(!fits()){
        copy.remove();
        if(!count) block.remove();
        // An empty page cannot fit this row: fail explicitly instead of clipping it.
        if(body.querySelectorAll('tbody tr').length === 0) throw new Error('ข้อมูลหนึ่งแถวยาวเกินหน้ากระดาษ A4 กรุณาย่อข้อความในรายการ');
        newPage(); block=shell(section); count=0;
        block.querySelector('tbody').appendChild(copy);
        if(!fits()) throw new Error('ข้อมูลหนึ่งแถวยาวเกินหน้ากระดาษ A4 กรุณาย่อข้อความในรายการ');
      }
      count++;
    });
  });
  return pages;
}

function _setSubstituteDriveStatus(message,url,retry){
  var status=document.getElementById('substituteDriveStatus');
  if(status) status.textContent=message;
  var link=document.getElementById('substituteDriveFileLink');
  if(link){
    link.hidden=!url; link.style.display=url?'inline-block':'none';
    if(url) link.href=url; else link.removeAttribute('href');
  }
  var button=document.getElementById('substituteDriveRetry');
  if(button){var allowed=!!retry && _isSubstituteDocumentAdmin();button.hidden=!allowed;button.style.display=allowed?'inline-block':'none';}
}
function _saveSubstitutePdfToDrive(blob,date,source){
  return new Promise(function(resolve,reject){
    var reader=new FileReader();
    reader.onerror=function(){reject(new Error('อ่านไฟล์ PDF เพื่อบันทึกไม่สำเร็จ'));};
    reader.onload=function(){
      var base64=String(reader.result).split(',')[1];
      schoolApi.withSuccessHandler(function(r){
        if(r && r.success) resolve(r);
        else reject(new Error(r && r.message || 'บันทึก PDF ลง Drive ไม่สำเร็จ'));
      }).withFailureHandler(function(e){reject(new Error(e && e.message || 'เชื่อมต่อ Google Drive ไม่สำเร็จ'));})
        .saveSubstituteAssignmentPdf({date:date,base64:base64,documentKey:source},APP.token);
    };
    reader.readAsDataURL(blob);
  });
}
async function downloadSubstituteAssignmentDocument(settings){
  var saveToDrive=!!(settings && settings.saveToDrive);
  if(saveToDrive && !_isSubstituteDocumentAdmin()) return Swal.fire('ไม่มีสิทธิ์','เฉพาะ Admin เท่านั้นที่บันทึกลง Google Drive ได้','warning');
  if(_substitutePdfBusy) return;
  var source=window._substituteAssignmentDocHtml;
  if(!source) return Swal.fire('ไม่พบเอกสาร','กรุณาแสดงเอกสารก่อนสร้าง PDF','warning');
  if(typeof html2pdf !== 'function'){
    if(saveToDrive) _setSubstituteDriveStatus('ยังไม่ได้บันทึก: โหลดระบบสร้าง PDF ไม่สำเร็จ',null,true);
    return Swal.fire('ไม่พบระบบสร้าง PDF','ตรวจสอบอินเทอร์เน็ตแล้วโหลดหน้าเว็บใหม่','error');
  }
  var date=document.getElementById('substituteDocDate').value;
  var filename='ใบมอบหมายงานสอนแทน_'+(date||'เอกสาร')+'.pdf';
  var host, renderFrame;
  _substitutePdfBusy=true;
  var driveSaveButton=document.getElementById('substituteDocDriveSaveBtn');
  if(driveSaveButton) driveSaveButton.disabled=true;
  var dateInput=document.getElementById('substituteDocDate');
  var showButton=document.getElementById('substituteDocShowBtn');
  dateInput.disabled=true; if(showButton) showButton.disabled=true;
  if(saveToDrive) _setSubstituteDriveStatus('กำลังสร้างและบันทึก PDF ลง Google Drive...');
  Swal.fire({title:'กำลังสร้าง PDF',text:'กรุณารอสักครู่',allowOutsideClick:false,allowEscapeKey:false,didOpen:function(){Swal.showLoading();}});
  try {
    // A dedicated A4 viewport prevents page/sidebar/modal CSS and mobile centering
    // from shifting html2pdf's cloned container outside the canvas.
    renderFrame=document.createElement('iframe');
    renderFrame.title='พื้นที่จัดหน้า PDF ชั่วคราว';
    renderFrame.setAttribute('aria-hidden','true');
    renderFrame.style.cssText='position:fixed!important;left:0!important;top:0!important;width:794px!important;height:1122px!important;border:0!important;margin:0!important;padding:0!important;transform:none!important;z-index:-1!important;pointer-events:none!important;';
    document.body.appendChild(renderFrame);
    var renderDoc=renderFrame.contentDocument;
    renderDoc.open();
    renderDoc.write('<!doctype html><html lang="th"><head><meta charset="utf-8"><style>html,body{margin:0!important;padding:0!important;width:794px!important;min-width:794px!important;max-width:none!important;overflow:visible!important;transform:none!important;direction:ltr!important;background:#fff;}'+_substitutePdfCss+'</style><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;700&display=swap"></head><body></body></html>');
    renderDoc.close();
    await new Promise(function(resolve,reject){
      var script=renderDoc.createElement('script');
      var timer=setTimeout(function(){reject(new Error('โหลดระบบสร้าง PDF ไม่ทัน กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่'));},20000);
      script.onload=function(){clearTimeout(timer);resolve();};
      script.onerror=function(){clearTimeout(timer);reject(new Error('โหลดระบบสร้าง PDF ไม่สำเร็จ'));};
      script.src='https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
      renderDoc.head.appendChild(script);
    });
    if(renderDoc.fonts){
      await Promise.race([Promise.all([renderDoc.fonts.load('400 25px "Sarabun"'),renderDoc.fonts.load('700 25px "Sarabun"')]),
        new Promise(function(resolve){setTimeout(resolve,8000);})]);
    }
    var parsed=new DOMParser().parseFromString(source,'text/html');
    host=renderDoc.createElement('div');
    host.style.cssText='width:794px;margin:0;padding:0;position:static;transform:none;';
    renderDoc.body.appendChild(host);
    var pages=_paginateSubstitutePdf(parsed,host), pdf;
    var options={margin:0,enableLinks:false,image:{type:'jpeg',quality:0.94},
      html2canvas:{scale:1.5,useCORS:true,logging:false,backgroundColor:'#ffffff',
        windowWidth:794,windowHeight:1122,scrollX:0,scrollY:0,x:0,y:0,width:794,height:1122,
        onclone:function(clonedDoc){
          // html2pdf normally centers its container; pin it before measuring.
          clonedDoc.documentElement.style.cssText='margin:0;padding:0;width:794px;overflow:visible;';
          clonedDoc.body.style.cssText='margin:0;padding:0;width:794px;overflow:visible;transform:none;';
          var container=clonedDoc.querySelector('.html2pdf__container');
          if(container){
            container.style.cssText='position:absolute!important;left:0!important;top:0!important;width:794px!important;height:1122px!important;margin:0!important;padding:0!important;transform:none!important;background:white;';
            if(container.parentElement) container.parentElement.style.cssText='position:absolute!important;left:0!important;top:0!important;width:794px!important;height:1122px!important;margin:0!important;padding:0!important;overflow:visible!important;';
          }
        }},
      jsPDF:{unit:'mm',format:'a4',orientation:'portrait',compress:true},pagebreak:{mode:[]}};
    // One A4 canvas at a time avoids long-canvas limits on mobile browsers.
    for(var i=0;i<pages.length;i++){
      Swal.update({text:'กำลังสร้างหน้า '+(i+1)+' / '+pages.length});
      var worker=renderFrame.contentWindow.html2pdf().set(options).from(pages[i]).toCanvas();
      var canvas=await worker.get('canvas');
      if(!canvas.width || !canvas.height) throw new Error('ไม่สามารถสร้างภาพเอกสารได้');
      if(!pdf){
        await worker.toPdf(); pdf=await worker.get('pdf');
        while(pdf.internal.getNumberOfPages()>1) pdf.deletePage(pdf.internal.getNumberOfPages());
      } else {
        pdf.addPage(); pdf.addImage(canvas.toDataURL('image/jpeg',0.94),'JPEG',0,0,210,297);
      }
      canvas.width=0; canvas.height=0;
      await new Promise(function(resolve){setTimeout(resolve,0);});
    }
    var blob=pdf.output('blob');
    if(!blob || !blob.size) throw new Error('ไฟล์ PDF ว่าง');
    var url=URL.createObjectURL(blob);
    _clearSubstitutePdfResult();
    var file=typeof File === 'function' ? new File([blob],filename,{type:'application/pdf'}) : null;
    _substitutePdfResult={url:url,file:file,blob:blob};
    var open=document.getElementById('substitutePdfOpen');
    open.href=url;
    var share=document.getElementById('substitutePdfShare');
    var canShare=false;
    try {canShare=!!(file && navigator.share && navigator.canShare && navigator.canShare({files:[file]}));} catch(ignore){}
    share.hidden=!canShare;
    document.getElementById('substitutePdfActions').hidden=false;
    if(saveToDrive){
      Swal.update({title:'กำลังบันทึก PDF ลง Google Drive',text:'กรุณารอสักครู่...'});
      _setSubstituteDriveStatus('สร้าง PDF แล้ว กำลังบันทึกลง Google Drive...');
      var saved=await _saveSubstitutePdfToDrive(blob,date,source);
      _setSubstituteDriveStatus(saved.reused?'เอกสารนี้บันทึกไว้แล้วใน Google Drive ':'บันทึก PDF ลง Google Drive สำเร็จ ',saved.fileUrl);
    }
    Swal.close();
    document.getElementById('substitutePdfActions').scrollIntoView({block:'nearest'});
  } catch(error){
    console.error('PDF Error:',error);
    if(saveToDrive) _setSubstituteDriveStatus('ยังไม่ได้ยืนยันการบันทึก: '+(error.message||'กรุณาลองอีกครั้ง'),null,true);
    Swal.fire(saveToDrive?'สร้างหรือบันทึก PDF ไม่สำเร็จ':'สร้าง PDF ไม่สำเร็จ',error.message||'กรุณาลองใหม่อีกครั้ง','error');
  } finally {
    if(renderFrame) renderFrame.remove();
    dateInput.disabled=false; if(showButton) showButton.disabled=false;
    _substitutePdfBusy=false;
    _setSubstituteDocumentActionsVisible(!!window._substituteAssignmentDocHtml);
  }
}
