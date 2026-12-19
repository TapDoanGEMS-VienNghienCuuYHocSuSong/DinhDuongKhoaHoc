/**
 * BACKEND GOOGLE APPS SCRIPT - CHUONG TRINH DINH DUONG KHOA HOC (LIMES - GEMS)
 * Dong bo truc tiep voi Master Data Dai Su Goc (Single Source of Truth)
 */

var MASTER_AMB_SHEET_ID = '1rfIixzXblB0ymQTxMtnUUJtQZg2dA5DES_rSsods8pM';
var MASTER_AMB_SHEET_NAME = ''; // De trong de tu dong lay sheet dau tien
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
    var sheet = getOrCreateRegSheet_();
    var rows = sheet.getDataRange().getValues();
    var headers = rows.length > 0 ? rows[0] : [];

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

    if (!fullName || !phoneNorm || !emailNorm) {
      return jsonOutput_({ status: 'error', message: 'Vui lòng điền đầy đủ Họ tên, Số điện thoại và Email.' });
    }

    // Kiem tra trung lap So dien thoai & Email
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
      if (rEmail && rEmail === emailNorm) {
        emailDup = true;
        existingCode = existingCode || String(rows[i][1] || '');
      }
    }

    if (phoneDup || emailDup) {
      var field = (phoneDup && emailDup) ? 'both' : (phoneDup ? 'phone' : 'email');
      return jsonOutput_({
        status: 'duplicate',
        field: field,
        existingCode: existingCode,
        message: 'Tài khoản đã tồn tại!'
      });
    }

    // Tra cuu Master Dai Su neu chua co Ma_Goc nhung trung SĐT/Email
    var masterList = getMasterAmbassadors_();
    if (!maGoc) {
      for (var m = 0; m < masterList.length; m++) {
        if ((masterList[m].phoneNorm && masterList[m].phoneNorm === phoneNorm) ||
            (masterList[m].emailNorm && masterList[m].emailNorm === emailNorm)) {
          maGoc = masterList[m].maGoc;
          maNhomTong = maNhomTong || masterList[m].maNhomTong;
          break;
        }
      }
    }

    // Tra cuu Ten_Nguoi_Moi tu Master neu co Ma_Nguoi_Moi
    if (maNguoiMoi && !tenNguoiMoi) {
      for (var k = 0; k < masterList.length; k++) {
        if (masterList[k].maGoc === maNguoiMoi) {
          tenNguoiMoi = masterList[k].fullName;
          if (!maNhomTong) maNhomTong = masterList[k].maNhomTong;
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
      sha256Hex_(emailNorm)
    ]);

    return jsonOutput_({
      status: 'success',
      ticketCode: ticketCode,
      maGoc: maGoc,
      maNhomTong: maNhomTong,
      tenNguoiMoi: tenNguoiMoi,
      message: 'Đăng ký thành công!'
    });
  } catch (err) {
    return jsonOutput_({ status: 'error', message: err.message });
  } finally {
    lock.releaseLock();
  }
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
  var idx = buildRegisteredIndex_();
  var master = getMasterAmbassadors_().map(function(m) {
    return {
      maGoc: m.maGoc,
      maNhomTong: m.maNhomTong,
      fullName: m.fullName,
      province: m.province
    };
  });
  return {
    status: 'ok',
    updatedAt: new Date().toISOString(),
    program: {
      title: 'DINH DƯỠNG KHOA HỌC',
      subtitle: 'CHƯƠNG TRÌNH ĐÀO TẠO KIẾN THỨC DINH DƯỠNG CỘNG ĐỒNG',
      motto: 'HỌC ĐỂ HIỂU – HIỂU ĐỂ THỰC HÀNH – THỰC HÀNH ĐỂ SỐNG KHỎE',
      timeRange: '20h00 – 21h30',
      dates: '5 – 7 – 12 – 14 – 19 – 21/01/2027',
      totalRegistered: idx.totalRegistered
    },
    ambassadors: master,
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
    var rMaGoc = String(rows[i][7] || '').trim().toUpperCase();
    var rPhone = normalizePhone_(rows[i][3]);
    var rEmail = String(rows[i][4] || '').trim().toLowerCase();
    if ((rMaGoc && rMaGoc === qUpper) || (qPhone && rPhone === qPhone) || (rEmail && rEmail === qEmail)) {
      matches.push({
        program: PROGRAM_CODE,
        ticketCode: rows[i][1],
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
