/**
 * BACKEND GOOGLE APPS SCRIPT v2.0 - CHUONG TRINH DINH DUONG KHOA HOC (LIMES - GEMS)
 * - Dong bo Master Data Dai Su Goc (Single Source of Truth)
 * - Tu dong doc anh banner, avatar giang vien, logo vien tu thu muc Drive du an
 * - Ho tro dang nhap xac thuc 3 yeu to (Ma so + So dien thoai + Ho va ten) cho ca Dai Su & Hoc Vien da dang ky
 * - Ho tro chuoi moi da tang (Dai su -> Khach moi da dang ky -> Nhan duyen tiep theo)
 */

var MASTER_AMB_SHEET_ID = '1rfIixzXblB0ymQTxMtnUUJtQZg2dA5DES_rSsods8pM';
var MASTER_AMB_SHEET_NAME = '';
var PROJECT_FOLDER_ID = '17at1sv7DepxiVmaaDZr-G6xClqHVC5jH';
var REG_SHEET_NAME = 'DangKy_DinhDuongKhoaHoc';
var PROGRAM_CODE = 'DDKH2027';

function doGet(e) {
  var params = (e && e.parameter) ? e.parameter : {};
  var action = String(params.action || 'publicData').trim();
  try {
    if (action === 'registeredIndex') {
      return jsonOutput_(buildRegisteredIndex_());
    }
    if (action === 'lookupMember') {
      var q = String(params.q || '').trim();
      return jsonOutput_(lookupMemberAllRoles_(q));
    }
    return jsonOutput_(buildPublicData_());
  } catch (err) {
    return jsonOutput_({ status: 'error', message: err.message });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    var payload = JSON.parse((e && e.postData && e.postData.contents) ? e.postData.contents : '{}');
    var action = String(payload.action || 'register').trim();

    if (action === 'loginMember') {
      return jsonOutput_(verifyMemberLogin_(payload));
    }

    return jsonOutput_(handleRegistration_(payload));
  } catch (err) {
    return jsonOutput_({ status: 'error', message: err.message });
  } finally {
    lock.releaseLock();
  }
}

function handleRegistration_(payload) {
  var sheet = getOrCreateRegSheet_();
  var rows = sheet.getDataRange().getValues();

  var fullName = String(payload.fullName || '').trim();
  var phoneNorm = normalizePhone_(payload.phone || '');
  var emailNorm = String(payload.email || '').trim().toLowerCase();
  var province = String(payload.province || '').trim();
  var role = String(payload.role || 'Học viên').trim();
  var maGoc = String(payload.maGoc || '').trim().toUpperCase();
  var maNhomTong = String(payload.maNhomTong || '').trim().toUpperCase();
  var maNguoiMoi = String(payload.maNguoiMoi || '').trim().toUpperCase();
  var tenNguoiMoi = String(payload.tenNguoiMoi || '').trim();
  var chuoiRef = String(payload.chuoiRef || '').trim();

  if (!fullName || !phoneNorm) {
    return { status: 'error', message: 'Vui lòng điền đầy đủ Họ và tên và Số điện thoại.' };
  }

  var phoneDup = false;
  var emailDup = false;
  var existingCode = '';
  for (var i = 1; i < rows.length; i++) {
    var rPhone = normalizePhone_(rows[i][3]);
    var rEmail = String(rows[i][4] || '').trim().toLowerCase();
    if (rPhone && rPhone === phoneNorm) {
      phoneDup = true;
      existingCode = existingCode || String(rows[i][1] || '');
    }
    if (emailNorm && rEmail && rEmail === emailNorm) {
      emailDup = true;
      existingCode = existingCode || String(rows[i][1] || '');
    }
  }

  if (phoneDup || emailDup) {
    var field = (phoneDup && emailDup) ? 'both' : (phoneDup ? 'phone' : 'email');
    return {
      status: 'duplicate',
      field: field,
      existingCode: existingCode,
      message: 'Tài khoản đã tồn tại!'
    };
  }

  var masterList = getMasterAmbassadors_();
  if (!maGoc) {
    for (var m = 0; m < masterList.length; m++) {
      if ((masterList[m].phoneNorm && masterList[m].phoneNorm === phoneNorm) ||
          (emailNorm && masterList[m].emailNorm && masterList[m].emailNorm === emailNorm)) {
        maGoc = masterList[m].maGoc;
        maNhomTong = maNhomTong || masterList[m].maNhomTong;
        break;
      }
    }
  }

  // Tra cuu Ten_Nguoi_Moi tu Master Dai Su hoac tu danh sach Hoc Vien da dang ky
  if (maNguoiMoi && !tenNguoiMoi) {
    for (var k = 0; k < masterList.length; k++) {
      if (masterList[k].maGoc === maNguoiMoi) {
        tenNguoiMoi = masterList[k].fullName;
        if (!maNhomTong) maNhomTong = masterList[k].maNhomTong;
        break;
      }
    }
  }
  if (maNguoiMoi && !tenNguoiMoi) {
    for (var r = 1; r < rows.length; r++) {
      var regTicket = String(rows[r][1] || '').trim().toUpperCase();
      var regMaGoc = String(rows[r][7] || '').trim().toUpperCase();
      if (regTicket === maNguoiMoi || (regMaGoc && regMaGoc === maNguoiMoi)) {
        tenNguoiMoi = String(rows[r][2] || '').trim();
        if (!maNhomTong && rows[r][8]) maNhomTong = String(rows[r][8]).trim().toUpperCase();
        break;
      }
    }
  }

  var ticketCode = 'DDKH-' + Utilities.formatString('%04d', rows.length);
  var nowStr = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm:ss');

  sheet.appendRow([
    nowStr,
    ticketCode,
    fullName,
    "'" + phoneNorm,
    emailNorm,
    province,
    role,
    maGoc,
    maNhomTong,
    maNguoiMoi,
    tenNguoiMoi,
    chuoiRef,
    sha256Hex_(phoneNorm),
    (emailNorm ? sha256Hex_(emailNorm) : '')
  ]);

  return {
    status: 'success',
    ticketCode: ticketCode,
    maGoc: maGoc,
    maNhomTong: maNhomTong,
    tenNguoiMoi: tenNguoiMoi,
    message: 'Đăng ký thành công!'
  };
}

/**
 * Xac thuc dang nhap 3 yeu to: Ma so (Ma Dai Su hoac Ma Ve) + So dien thoai + Ho va ten
 */
function verifyMemberLogin_(payload) {
  var inputCode = String(payload.code || '').trim().toUpperCase();
  var inputPhone = normalizePhone_(payload.phone || '');
  var inputNameNorm = normalizeName_(payload.fullName || '');

  if (!inputCode || !inputPhone || !inputNameNorm) {
    return { status: 'error', message: 'Vui lòng nhập đầy đủ Mã số, Số điện thoại và Họ và tên.' };
  }

  var sheet = getOrCreateRegSheet_();
  var rows = sheet.getDataRange().getValues();

  // 1. Kiem tra trong danh sach Master Dai Su Goc
  var masterList = getMasterAmbassadors_();
  for (var i = 0; i < masterList.length; i++) {
    var amb = masterList[i];
    if (amb.maGoc === inputCode &&
        amb.phoneNorm === inputPhone &&
        normalizeName_(amb.fullName) === inputNameNorm) {
      var invitedCount = countInvitedBy_(rows, amb.maGoc);
      return {
        status: 'success',
        memberType: 'ambassador',
        code: amb.maGoc,
        groupCode: amb.maNhomTong || (/^\d{2}/.test(amb.maGoc) ? amb.maGoc.slice(0, 2) + 'GEMS' : '01GEMS'),
        fullName: amb.fullName,
        rootRef: '',
        invitedCount: invitedCount
      };
    }
  }

  // 2. Kiem tra trong danh sach da dang ky chuong trinh (Khach moi / Hoc vien)
  for (var r = 1; r < rows.length; r++) {
    var ticketCode = String(rows[r][1] || '').trim().toUpperCase();
    var rName = String(rows[r][2] || '').trim();
    var rPhone = normalizePhone_(rows[r][3]);
    var rMaGoc = String(rows[r][7] || '').trim().toUpperCase();
    var rGroup = String(rows[r][8] || '').trim().toUpperCase();
    var rInviter = String(rows[r][9] || '').trim().toUpperCase();

    var codeMatched = (ticketCode === inputCode) || (rMaGoc && rMaGoc === inputCode);
    if (codeMatched && rPhone === inputPhone && normalizeName_(rName) === inputNameNorm) {
      var shareCode = rMaGoc || ticketCode;
      var groupCode = rGroup || (/^\d{2}/.test(shareCode) ? shareCode.slice(0, 2) + 'GEMS' : '00GEMS');
      var invitedCountReg = countInvitedBy_(rows, shareCode);
      return {
        status: 'success',
        memberType: rMaGoc ? 'ambassador' : 'participant',
        code: shareCode,
        groupCode: groupCode,
        fullName: rName,
        rootRef: rInviter || 'lan-toa',
        invitedCount: invitedCountReg
      };
    }
  }

  return {
    status: 'invalid',
    message: 'Thông tin đăng nhập chưa chính xác. Vui lòng kiểm tra lại đúng Mã số (Mã Đại sứ hoặc Mã vé), Số điện thoại và Họ và tên.'
  };
}

function countInvitedBy_(rows, codeUpper) {
  var count = 0;
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][9] || '').trim().toUpperCase() === codeUpper) count++;
  }
  return count;
}

function getDriveProjectMedia_() {
  var media = {
    logoUrl: 'https://lh3.googleusercontent.com/d/1Btb4oFev7LUM0yUxBfPmv6HUaCy3XkRf=w256',
    bannerUrl: 'https://lh3.googleusercontent.com/d/1z4MKJqMTEi1utx3aZt80O3ducwmAzisB=w1600',
    avatarUrl: 'https://lh3.googleusercontent.com/d/1NfeYnT29Rp4dRtt3M66nNDPZ3jvyb7PO=w800'
  };
  try {
    var folder = DriveApp.getFolderById(PROJECT_FOLDER_ID);
    var files = folder.getFiles();
    while (files.hasNext()) {
      var f = files.next();
      var name = String(f.getName() || '').toLowerCase();
      var fid = f.getId();
      if (name.indexOf('logo_vien') >= 0 || name.indexOf('logo') >= 0) {
        media.logoUrl = 'https://lh3.googleusercontent.com/d/' + fid + '=w256';
      } else if (name.indexOf('banner') >= 0) {
        media.bannerUrl = 'https://lh3.googleusercontent.com/d/' + fid + '=w1600';
      } else if (name.indexOf('avatar') >= 0 || name.indexOf('giang_vien') >= 0 || name.indexOf('giảng viên') >= 0) {
        media.avatarUrl = 'https://lh3.googleusercontent.com/d/' + fid + '=w800';
      }
    }
  } catch (e) {}
  return media;
}

function getOrCreateRegSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(REG_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(REG_SHEET_NAME);
    sheet.appendRow([
      'Thoi_Gian_Dang_Ky',
      'Ma_Ve',
      'Ho_Va_Ten',
      'So_Dien_Thoai',
      'Email',
      'Tinh_Thanh',
      'Vai_Tro_Chuong_Trinh',
      'Ma_Goc',
      'Ma_Nhom_Tong',
      'Ma_Nguoi_Moi',
      'Ten_Nguoi_Moi',
      'Chuoi_Ref',
      'Phone_Hash',
      'Email_Hash'
    ]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function getMasterAmbassadors_() {
  var ss = SpreadsheetApp.openById(MASTER_AMB_SHEET_ID);
  var sheet = MASTER_AMB_SHEET_NAME ? ss.getSheetByName(MASTER_AMB_SHEET_NAME) : ss.getSheets()[0];
  if (!sheet) return [];
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  var headers = values[0].map(function(h) { return String(h || '').trim().toLowerCase(); });

  var idxCode = findCol_(headers, ['ma_goc', 'mã gốc', 'ma_dai_su', 'mã đại sứ', 'id']);
  var idxGroup = findCol_(headers, ['ma_nhom_tong', 'mã nhóm tổng', 'nhom_tong', 'nhóm tổng', 'group']);
  var idxName = findCol_(headers, ['ho_va_ten', 'họ và tên', 'ho_ten', 'họ tên', 'ten', 'tên']);
  var idxPhone = findCol_(headers, ['so_dien_thoai', 'số điện thoại', 'sdt', 'phone', 'điện thoại']);
  var idxEmail = findCol_(headers, ['email', 'thư điện tử']);
  var idxProv = findCol_(headers, ['tinh_thanh', 'tỉnh thành', 'tỉnh/thành', 'dia_phuong', 'province']);

  var list = [];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    var name = idxName >= 0 ? String(row[idxName] || '').trim() : '';
    var code = idxCode >= 0 ? String(row[idxCode] || '').trim().toUpperCase() : '';
    if (!name && !code) continue;
    var group = idxGroup >= 0 ? String(row[idxGroup] || '').trim().toUpperCase() : '';
    if (!group && /^\d{2}/.test(code)) group = code.slice(0, 2) + 'GEMS';
    list.push({
      maGoc: code,
      maNhomTong: group,
      fullName: name,
      province: idxProv >= 0 ? String(row[idxProv] || '').trim() : '',
      phoneNorm: idxPhone >= 0 ? normalizePhone_(row[idxPhone]) : '',
      emailNorm: idxEmail >= 0 ? String(row[idxEmail] || '').trim().toLowerCase() : ''
    });
  }
  return list;
}

function buildRegisteredIndex_() {
  var sheet = getOrCreateRegSheet_();
  var rows = sheet.getDataRange().getValues();
  var phoneHashes = [];
  var emailHashes = [];
  for (var i = 1; i < rows.length; i++) {
    var p = normalizePhone_(rows[i][3]);
    var e = String(rows[i][4] || '').trim().toLowerCase();
    if (p) phoneHashes.push(sha256Hex_(p));
    if (e) emailHashes.push(sha256Hex_(e));
  }
  return {
    status: 'ok',
    totalRegistered: Math.max(0, rows.length - 1),
    registeredPhoneHashes: phoneHashes,
    registeredEmailHashes: emailHashes
  };
}

function buildPublicData_() {
  var sheet = getOrCreateRegSheet_();
  var rows = sheet.getDataRange().getValues();
  var idx = buildRegisteredIndex_();
  var master = getMasterAmbassadors_().map(function(m) {
    return {
      maGoc: m.maGoc,
      maNhomTong: m.maNhomTong,
      fullName: m.fullName,
      province: m.province
    };
  });
  var registeredInviters = [];
  for (var i = 1; i < rows.length; i++) {
    var ticket = String(rows[i][1] || '').trim().toUpperCase();
    var name = String(rows[i][2] || '').trim();
    var group = String(rows[i][8] || '').trim().toUpperCase();
    if (ticket && name) {
      registeredInviters.push({ code: ticket, fullName: name, maNhomTong: group });
    }
  }
  return {
    status: 'ok',
    updatedAt: new Date().toISOString(),
    media: getDriveProjectMedia_(),
    program: {
      title: 'DINH DƯỠNG KHOA HỌC',
      subtitle: 'CHƯƠNG TRÌNH ĐÀO TẠO KIẾN THỨC DINH DƯỠNG CỘNG ĐỒNG',
      motto: 'HỌC ĐỂ HIỂU – HIỂU ĐỂ THỰC HÀNH – THỰC HÀNH ĐỂ SỐNG KHỎE',
      timeRange: '20h00 – 21h30',
      dates: '5 – 7 – 12 – 14 – 19 – 21/01/2027',
      totalRegistered: idx.totalRegistered
    },
    ambassadors: master,
    registeredInviters: registeredInviters,
    registeredPhoneHashes: idx.registeredPhoneHashes,
    registeredEmailHashes: idx.registeredEmailHashes
  };
}

function lookupMemberAllRoles_(q) {
  var query = String(q || '').trim();
  if (!query) return { status: 'ok', matches: [] };
  var qUpper = query.toUpperCase();
  var qPhone = normalizePhone_(query);
  var qEmail = query.toLowerCase();
  var sheet = getOrCreateRegSheet_();
  var rows = sheet.getDataRange().getValues();
  var matches = [];
  for (var i = 1; i < rows.length; i++) {
    var rTicket = String(rows[i][1] || '').trim().toUpperCase();
    var rMaGoc = String(rows[i][7] || '').trim().toUpperCase();
    var rPhone = normalizePhone_(rows[i][3]);
    var rEmail = String(rows[i][4] || '').trim().toLowerCase();
    if (rTicket === qUpper || (rMaGoc && rMaGoc === qUpper) || (qPhone && rPhone === qPhone) || (rEmail && rEmail === qEmail)) {
      matches.push({
        program: PROGRAM_CODE,
        ticketCode: rTicket,
        fullName: rows[i][2],
        role: rows[i][6],
        maGoc: rMaGoc,
        maNhomTong: rows[i][8],
        maNguoiMoi: rows[i][9],
        tenNguoiMoi: rows[i][10]
      });
    }
  }
  return { status: 'ok', matches: matches };
}

function findCol_(headers, candidates) {
  for (var i = 0; i < candidates.length; i++) {
    var idx = headers.indexOf(candidates[i]);
    if (idx >= 0) return idx;
  }
  return -1;
}

function normalizePhone_(raw) {
  var digits = String(raw || '').replace(/\D/g, '');
  if (digits.indexOf('84') === 0 && digits.length >= 10) {
    digits = '0' + digits.slice(2);
  }
  return digits;
}

function normalizeName_(raw) {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .replace(/\s+/g, ' ')
    .toLowerCase().trim();
}

function sha256Hex_(text) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8);
  return bytes.map(function(b) {
    var v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? '0' + v : v;
  }).join('');
}

function jsonOutput_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
