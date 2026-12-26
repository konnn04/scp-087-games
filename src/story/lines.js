// Every spoken line: id -> [speaker, english, vietnamese, (optional) text sent to TTS]
// speakers: doc = Dr. at Control (radio) · fake = the voice that is NOT Control · hale = guard
//           tech = technician · d9884 = Exploration III subject · child = the source
export const LINES = {
  // ── PROLOGUE ───────────────────────────────────────────────
  p01: ['doc', 'State your designation for the recording.', 'Đọc mã định danh của bạn để ghi hình.'],
  p02: ['doc', 'You have agreed to one descent. In exchange, your file will be closed.', 'Bạn đã đồng ý đi xuống một lần. Đổi lại, hồ sơ của bạn sẽ được đóng.'],
  p03: ['doc', 'You will wear a camera and a headset. Mine is the only voice you will hear.', 'Bạn sẽ đeo camera và tai nghe. Giọng của tôi là giọng duy nhất bạn nghe thấy.'],
  p04: ['tech', 'Hold still. Almost. Okay, you are live.', 'Đứng yên. Sắp xong. Rồi, có hình rồi đấy.'],
  p05: ['tech', 'It never stops recording. Even when you think it has.', 'Nó không bao giờ ngừng ghi. Kể cả khi bạn tưởng nó đã ngừng.'],
  p06: ['doc', 'Walk to the end of the hallway. Take the flood lamp and the pack.', 'Đi tới cuối hành lang. Lấy đèn pha và ba lô.'],
  p07: ['hale', 'Seven seven one four? I am Hale. I walk people to the door. I do not go through it.', '7714 phải không? Tôi là Hale. Tôi đưa người ta tới cửa. Tôi không bước qua nó.'],
  p08: ['hale', 'It is a janitor closet. That is what the sign says.', 'Kho lao công thôi. Biển ghi vậy mà.'],
  p09: ['hale', 'Two. Neither of them was much for talking after.', 'Hai người. Sau đó chẳng ai nói năng gì nhiều nữa.'],
  p10: ['hale', 'Yeah. Smart.', 'Ừ. Khôn đấy.'],
  p11: ['doc', 'Turn the lamp on and point it back down the hallway.', 'Bật đèn lên và chiếu ngược lại dọc hành lang.'],
  p12: ['doc', 'Thank you. The lamp is functioning properly. Remember how far that light reached.', 'Cảm ơn. Đèn hoạt động bình thường. Hãy nhớ ánh sáng đó chiếu được bao xa.'],
  p13: ['hale', 'Listen. When you come back up, knock. I will be right here. You knock, I open. Okay?', 'Nghe này. Khi quay lên thì gõ cửa. Tôi đứng ngay đây. Bạn gõ, tôi mở. Nhé?'],
  p14: ['doc', 'Open it.', 'Mở cửa.'],
  p15: ['doc', 'Step onto the first platform, please.', 'Mời bước lên chiếu nghỉ đầu tiên.'],

  // ── PART I ─────────────────────────────────────────────────
  a01: ['doc', 'Shine your lamp down the stairs. How many steps can you see?', 'Chiếu đèn xuống cầu thang. Bạn thấy được bao nhiêu bậc?'],
  a02: ['doc', 'Nine. That is consistent. Please continue to the first landing.', 'Chín. Khớp với dữ liệu. Mời đi tiếp tới chiếu nghỉ thứ nhất.'],
  a03: ['doc', 'As per our agreement, please continue.', 'Theo thỏa thuận của chúng ta, mời đi tiếp.'],
  a04: ['doc', 'Reason for stopping?', 'Lý do dừng lại?'],
  a05: ['doc', 'We are not receiving any such audio. Please attach a light to the wall.', 'Chúng tôi không thu được âm thanh nào như vậy. Hãy gắn một đèn lên tường.'],
  a05b: ['doc', 'Noted. Please attach a light to the wall.', 'Đã ghi nhận. Hãy gắn một đèn lên tường.'],
  a06: ['doc', 'Now turn off your flood lamp.', 'Bây giờ hãy tắt đèn pha.'],
  a07: ['doc', 'Thank you. You may turn it back on. Attach one light at every landing. Continue down until you notice anything unusual.', 'Cảm ơn. Bạn có thể bật lại. Gắn một đèn ở mỗi chiếu nghỉ. Đi tiếp cho tới khi thấy điều gì bất thường.'],
  a08: ['doc', 'We are picking up the child as well now. Approximately two hundred meters below you. Please continue.', 'Giờ chúng tôi cũng thu được tiếng đứa trẻ. Khoảng hai trăm mét bên dưới bạn. Mời đi tiếp.'],
  a09: ['doc', 'How many steps was that flight?', 'Nhịp cầu thang vừa rồi có bao nhiêu bậc?'],
  a10: ['doc', 'It has always been thirteen. Please keep counting.', 'Luôn luôn là mười ba. Hãy tiếp tục đếm.'],
  a11: ['doc', 'Look back up the stairs. Can you see your last light?', 'Nhìn ngược lên cầu thang. Bạn còn thấy đèn vừa gắn không?'],
  a12: ['doc', 'That light is still drawing power. Something is standing in front of it. Please continue.', 'Chiếc đèn đó vẫn đang tiêu thụ điện. Có thứ gì đó đang đứng chắn trước nó. Mời đi tiếp.'],
  a13: ['doc', 'You missed a landing. That is noted.', 'Bạn bỏ sót một chiếu nghỉ. Đã ghi nhận.'],
  a14: ['doc', 'Please continue.', 'Mời đi tiếp.'],
  a15: ['doc', 'Reason for stopping? Please continue down.', 'Lý do dừng lại? Mời đi tiếp xuống.'],
  a16: ['doc', 'You are going the wrong way. Please continue down.', 'Bạn đang đi sai hướng. Mời đi tiếp xuống.'],

  // ── REFUSAL ────────────────────────────────────────────────
  r01: ['doc', 'We had an agreement.', 'Chúng ta đã có thỏa thuận.'],
  r02: ['hale', 'I said I would open it. Come on. Out.', 'Tôi đã nói là tôi sẽ mở mà. Nào. Ra đi.'],

  // ── PART II ────────────────────────────────────────────────
  b01: ['doc', 'This is the seventeenth landing. There should be a stain on the floor. Describe it.', 'Đây là chiếu nghỉ thứ mười bảy. Trên sàn sẽ có một vết bẩn. Hãy mô tả nó.'],
  b02: ['doc', 'It should have been dry for months.', 'Đáng lẽ nó phải khô từ nhiều tháng trước rồi.'],
  b03: ['doc', 'The second subject lay on that spot for fourteen minutes. We never learned what was standing over him.', 'Đối tượng thứ hai đã nằm tại đó mười bốn phút. Chúng tôi chưa từng biết thứ gì đã đứng bên trên anh ta.'],
  b04: ['doc', 'That is one of ours. The second subject placed eighty nine of them. We never found one.', 'Đó là đèn của chúng tôi. Đối tượng thứ hai đã gắn tám mươi chín cái. Chúng tôi chưa từng tìm lại được cái nào.'],
  b05: ['doc', 'How many steps was that one?', 'Nhịp vừa rồi có bao nhiêu bậc?'],
  b06: ['doc', 'Our footage shows thirteen.', 'Hình ảnh của chúng tôi cho thấy mười ba.'],
  b07: ['doc', 'Your pedometer recorded fourteen.', 'Máy đếm bước của bạn ghi nhận mười bốn.'],
  b08: ['doc', 'Your heart rate has doubled. Did you see something?', 'Nhịp tim của bạn vừa tăng gấp đôi. Bạn có thấy gì không?'],
  b09: ['doc', 'There is nothing on our footage. Please continue.', 'Không có gì trên hình ảnh của chúng tôi. Mời đi tiếp.'],

  // ── PART III: the landing that repeats ─────────────────────
  d01: ['doc', 'Stop there. That is landing thirty three. You passed landing thirty three four minutes ago.', 'Dừng lại đó. Đây là chiếu nghỉ ba mươi ba. Bạn đã đi qua chiếu nghỉ ba mươi ba từ bốn phút trước.'],
  d02: ['doc', 'Look at it carefully. The number. The notice. The light. The chair, and what is on it. The drain. Remember all of it.', 'Hãy nhìn thật kỹ. Con số. Tấm biển. Chiếc đèn. Cái ghế và thứ nằm trên ghế. Nắp cống. Ghi nhớ tất cả.'],
  d03: ['doc', 'If the next one is exactly the same, go down. If anything is different, turn around and go back up. Do not accept a wrong one.', 'Nếu cái tiếp theo giống hệt, hãy đi xuống. Nếu có bất cứ thứ gì khác, hãy quay lại và đi lên. Đừng chấp nhận một cái sai.'],
  d04: ['doc', 'Good. Again.', 'Tốt. Làm lại.'],
  d05: ['doc', 'No. That was not the same landing. Start again.', 'Không. Đó không phải cùng một chiếu nghỉ. Làm lại từ đầu.'],
  d06: ['doc', 'Nothing had changed on that one. Start again.', 'Chiếu nghỉ đó không có gì thay đổi. Làm lại từ đầu.'],
  d07: ['fake', 'This one is correct. Please continue down.', 'Cái này đúng rồi. Mời đi tiếp xuống.'],
  d08: ['doc', 'Who told you that one was correct?', 'Ai nói với bạn là cái đó đúng?'],
  d09: ['doc', 'Thirty four. Telemetry is moving again. Whatever that was, it let you through.', 'Ba mươi bốn. Số liệu lại nhúc nhích rồi. Dù đó là thứ gì, nó đã để bạn đi qua.'],
  d10: ['doc', 'Good. It is running out of mistakes.', 'Tốt. Nó sắp hết lỗi để mắc rồi.'],

  // ── PART V: dead air ───────────────────────────────────────
  g01: ['fake', 'You are doing very well. Please continue down.', 'Bạn đang làm rất tốt. Mời đi tiếp xuống.'],
  g02: ['fake', 'Turn your lamp on. We cannot see you.', 'Bật đèn lên. Chúng tôi không nhìn thấy bạn.'],
  g03: ['fake', 'You have stopped breathing. Are you all right?', 'Bạn vừa ngừng thở. Bạn có ổn không?'],
  g04: ['fake', 'There is no door on this landing.', 'Không có cánh cửa nào trên chiếu nghỉ này.'],
  g05: ['fake', 'There you are.', 'Bạn đây rồi.'],

  // ── PART VI: B-113 ─────────────────────────────────────────
  j01: ['fake', 'Seven seven one four. You are not on the plan. Return to the stairs.', '7714. Vị trí của bạn không có trên sơ đồ. Hãy quay lại cầu thang.'],
  j02: ['fake', 'Room one one five is not part of this exploration.', 'Phòng 115 không thuộc cuộc thám hiểm này.'],
  j03: ['fake', 'Leave it running.', 'Cứ để nó chạy.'],
  j04: ['hale', 'Hello? Who is this? This phone has been dead for years.', 'Alô? Ai đấy? Cái điện thoại này hỏng từ mấy năm nay rồi.'],
  j05: ['hale', 'Seven seven one four? No. No, the doc lost you at fifty one. He has been calling you for two hours. So who have you been.', '7714? Không. Không, bác sĩ mất liên lạc với bạn từ tầng năm mươi mốt. Ông ấy gọi bạn suốt hai tiếng rồi. Vậy bạn đã.'],
  j06: ['hale', 'I am still at the door. You hear me? I am not going anywhere.', 'Tôi vẫn ở cửa đây. Nghe không? Tôi không đi đâu hết.'],
  j07: ['fake', 'The machine was a courtesy. Please continue down.', 'Cái máy đó chỉ là phép lịch sự thôi. Mời đi tiếp xuống.'],
  j08: ['fake', 'Leave the camera on.', 'Cứ để camera bật.'],

  // ── PART IV: fifty-one ─────────────────────────────────────
  c01: ['doc', 'This is as far as the first subject went. Examine the wall.', 'Đối tượng đầu tiên chỉ xuống được tới đây. Hãy kiểm tra bức tường.'],
  c02: ['doc', 'He saw a face at the bottom of this flight. It was looking at him.', 'Anh ta đã thấy một khuôn mặt ở cuối nhịp này. Nó đang nhìn anh ta.'],
  c03: ['doc', 'Turn off your lamp. We need to listen. Do not turn it on until I tell you.', 'Tắt đèn đi. Chúng tôi cần lắng nghe. Đừng bật lại cho tới khi tôi yêu cầu.'],
  c04: ['fake', 'Thank you. You may turn it back on.', 'Cảm ơn. Bạn có thể bật lại.'],
  c05: ['doc', 'Seven seven one four. I did not say that. Leave the lamp off.', '7714. Tôi không hề nói câu đó. Để đèn tắt.'],
  c06: ['doc', 'All right. Lamp on. Slowly.', 'Được rồi. Bật đèn lên. Từ từ thôi.'],
  c07: ['fake', 'Is it moving?', 'Nó có di chuyển không?'],
  c08: ['fake', 'Please approach and further illuminate the entity.', 'Hãy tiến lại gần và chiếu sáng thực thể.'],
  c09: ['fake', 'Thank you. Please continue down.', 'Cảm ơn. Mời đi tiếp xuống.'],
  c10: ['fake', 'Watch the first step.', 'Coi chừng bậc đầu tiên.'],

  // ── PART IV ────────────────────────────────────────────────
  e01: ['fake', 'There is a hole in this landing. Drop one of your lights into it.', 'Có một cái hố trên chiếu nghỉ này. Hãy thả một chiếc đèn xuống đó.'],
  e02: ['fake', 'Is that the same light?', 'Có phải cùng một chiếc đèn không?'],
  e03: ['fake', 'There is nobody on this landing. Please continue down.', 'Không có ai trên chiếu nghỉ này cả. Mời đi tiếp xuống.'],
  z01: ['d9884', 'Are you real?', 'Bạn có thật không?'],
  z02: ['d9884', 'They gave me food for one day. I am still not hungry.', 'Họ đưa tôi đồ ăn cho một ngày. Tới giờ tôi vẫn chưa thấy đói.'],
  z03: ['d9884', 'Is he still talking to you? The doctor?', 'Ông ta vẫn nói chuyện với bạn chứ? Ông bác sĩ ấy?'],
  z04: ['d9884', 'My headset broke at fifty one. He still talks to me.', 'Tai nghe của tôi hỏng từ tầng năm mươi mốt. Ông ta vẫn nói chuyện với tôi.'],
  z05: ['d9884', 'It never looked at me. Not once. It looks at the camera.', 'Nó chưa từng nhìn tôi. Chưa một lần. Nó nhìn vào camera.'],
  z06: ['d9884', 'Somebody is watching this. That is who it wants.', 'Có ai đó đang xem đoạn phim này. Đó mới là kẻ nó muốn.'],
  e04: ['doc', 'Respond. Seven seven one four, respond! We lost your audio at landing fifty one. That was two hours ago. Who have you been talking to?', 'Trả lời đi. 7714, trả lời! Chúng tôi mất tiếng của bạn từ tầng năm mươi mốt. Hai tiếng trước rồi. Bạn đã nói chuyện với ai vậy?'],
  e05: ['fake', 'Please continue down.', 'Mời đi tiếp xuống.'],
  e06: ['doc', 'Turn around and come back up. Now.', 'Quay lại và đi lên ngay. Ngay bây giờ.'],
  z07: ['d9884', 'Do not turn around.', 'Đừng quay lại.'],

  // ── PART V ─────────────────────────────────────────────────
  f01: ['doc', 'Seven seven one four. You are on the ninth landing. Do not ask me how. Come up. Hale has the door.', '7714. Bạn đang ở chiếu nghỉ thứ chín. Đừng hỏi tôi vì sao. Đi lên đi. Hale đang giữ cửa.'],
  f02: ['child', 'Please. Down here.', 'Làm ơn. Dưới này.'],
  f03: ['doc', 'Keep climbing. Do not look at the lights behind you.', 'Cứ leo tiếp. Đừng nhìn những chiếc đèn phía sau.'],
  f04: ['hale', 'Doc? Somebody is knocking.', 'Bác sĩ? Có ai đó đang gõ cửa.'],
  f05: ['doc', 'That is not possible. I am watching the feed. Seven seven one four is on landing four hundred and sixty nine. Still going down.', 'Không thể nào. Tôi đang xem hình ảnh trực tiếp. 7714 đang ở chiếu nghỉ bốn trăm sáu mươi chín. Vẫn đang đi xuống.'],
  f06: ['hale', 'It is knocking the way I told them to.', 'Nó đang gõ đúng như cách tôi đã dặn người đó.'],
  f07: ['doc', 'Step away from the door.', 'Tránh xa cánh cửa ra.'],
  f08: ['hale', 'I said I would open it.', 'Tôi đã hứa là tôi sẽ mở mà.'],
  f09: ['doc', 'Get the foam.', 'Mang tấm xốp cách âm tới đây.'],
  // ── THE RECORDING ENDS ─────────────────────────────────────
  k01: ['child', 'Where are you?', 'Bạn đâu rồi?'],
  k02: ['child', 'I cannot see you.', 'Tôi không thấy bạn.'],
  k03: ['hale', 'Four knocks. That is my signal. Doc, that is my signal.', 'Bốn tiếng gõ. Đúng tín hiệu của tôi. Bác sĩ, đúng tín hiệu của tôi rồi.'],
  k04: ['doc', 'I have no picture. I cannot tell you what is out there.', 'Tôi không có hình. Tôi không thể nói cho anh biết ngoài đó là thứ gì.'],
  k05: ['hale', 'Good.', 'Tốt.'],
  k06: ['hale', 'Hey. Hey, I have got you. Do not look back. Come on. Up.', 'Này. Này, tôi giữ được bạn rồi. Đừng nhìn lại. Nào. Đứng dậy.'],
  h01: ['child', 'Help. Please. Help.', 'Cứu. Làm ơn. Cứu với.'],
  h02: ['doc', 'It is not looking at the subject.', 'Nó không nhìn đối tượng.'],
  h03: ['doc', 'Who else is watching this?', 'Còn ai khác đang xem đoạn này?'],
  h04: ['child', 'Down here.', 'Dưới này.'],
};

export const SPEAKERS = {
  doc: { en: 'Dr. ██████', vi: 'TS. ██████' },
  fake: { en: 'Dr. ██████', vi: 'TS. ██████' }, // on purpose: the player is never told
  hale: { en: 'Agent Hale', vi: 'Đặc vụ Hale' },
  tech: { en: 'Technician', vi: 'Kỹ thuật viên' },
  d9884: { en: 'D-9884', vi: 'D-9884' },
  child: { en: '[from below]', vi: '[từ bên dưới]' },
  you: { en: 'You', vi: 'Bạn' },
};
