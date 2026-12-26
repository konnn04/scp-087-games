// Pages the player can recover. id -> { t: [en, vi] title, b: [en, vi] body }
export const PAGES = {
  n1: { t: ['Facilities memo, taped to the notice board', 'Thông báo cơ sở vật chất, dán trên bảng tin'], b: [
    'Closet B-113 is out of use. Staff who hear knocking from inside are asked not to knock back.\n\nIt has begun to use the same rhythm.',
    'Kho B-113 ngừng sử dụng. Nhân viên nghe thấy tiếng gõ từ bên trong được yêu cầu không gõ lại.\n\nNó đã bắt đầu gõ theo đúng nhịp đó.'] },
  n2: { t: ['Notebook page, D-9035 (1 of 3)', 'Trang sổ tay, D-9035 (1/3)'], b: [
    'They said put a light on every landing so I can find my way back. I have put up forty.\n\nWhen I look up I can only ever see the last one.\n\nI asked him if the others were still on. He said please continue.',
    'Họ bảo gắn đèn ở mỗi chiếu nghỉ để tôi biết đường về. Tôi đã gắn bốn mươi cái.\n\nMỗi lần ngước lên, tôi chỉ thấy được đúng cái cuối cùng.\n\nTôi hỏi ông ta mấy cái kia còn sáng không. Ông ta nói mời đi tiếp.'] },
  n3: { t: ['Notebook page, D-9035 (2 of 3)', 'Trang sổ tay, D-9035 (2/3)'], b: [
    'It is not behind me when I turn round. It is behind me when I turn back.\n\nThe crying gets no closer. I think it is not a child. I think it is what works.',
    'Khi tôi quay lại thì nó không ở sau lưng. Khi tôi quay lên trước thì nó ở sau lưng.\n\nTiếng khóc không hề gần hơn. Tôi nghĩ đó không phải trẻ con. Tôi nghĩ đó chỉ là cách có hiệu quả.'] },
  n4: { t: ['Printed sheet, landing 34', 'Tờ giấy in, chiếu nghỉ 34'], b: [
    'TELEMETRY NOTE. Three units have reported landing thirty three more than once. Each copy carries a single error.\n\nWe believe SCP-087 is building landings by looking at ours. It is getting better at it.',
    'GHI CHÚ ĐO ĐẠC. Ba thiết bị đã báo cáo chiếu nghỉ ba mươi ba nhiều hơn một lần. Mỗi bản sao có đúng một lỗi.\n\nChúng tôi cho rằng SCP-087 dựng các chiếu nghỉ bằng cách nhìn những cái chúng ta đã thấy. Nó đang làm ngày càng giống.'] },
  n5: { t: ['Interview extract, D-8432', 'Trích phỏng vấn, D-8432'], b: [
    'Q. You ran past fifty one landings. Did it follow you?\nA. It did not have to run.\nQ. Explain.\nA. It was already on every one of them. It was waiting for the light to get there.',
    'H. Anh đã chạy qua năm mươi mốt chiếu nghỉ. Nó có đuổi theo không?\nĐ. Nó không cần phải chạy.\nH. Hãy giải thích.\nĐ. Nó đã ở sẵn trên từng chiếu nghỉ rồi. Nó chỉ chờ ánh sáng tới nơi.'] },
  n6: { t: ['Notebook page, D-9035 (3 of 3)', 'Trang sổ tay, D-9035 (3/3)'], b: [
    'It climbs. You will know because the lights below you go out one after another.\n\nGet onto a landing. Back against the wall. Lamp off. Hold your breath and do not move your feet until it has gone by.\n\nIt will be very close. Let it be close.',
    'Nó leo lên. Bạn sẽ biết vì những chiếc đèn bên dưới tắt dần từng cái một.\n\nVào chiếu nghỉ. Lưng áp sát tường. Tắt đèn. Nín thở và đừng nhúc nhích chân cho tới khi nó đi qua.\n\nNó sẽ ở rất gần. Cứ để nó ở gần.'] },
  n7: { t: ['Torn corner of a page', 'Góc giấy bị xé'], b: [
    'it cannot hear you over its own crying\n\nbreathe when it sobs\nstop when it stops',
    'nó không nghe thấy bạn khi chính nó đang khóc\n\nthở khi nó nức nở\nngừng khi nó ngừng'] },
  n8: { t: ['Records office: viewers of Exploration III', 'Phòng hồ sơ: người đã xem Thám hiểm III'], b: [
    'Four people have watched the final recording to the end. All four, asked separately, say the face is not looking at the subject. It is looking out of the picture, at them.\n\nAll four have since asked to be moved to rooms without stairs.\n\nProposal: SCP-087-1 does not want whoever goes down. It wants whoever is watching.',
    'Bốn người đã xem đoạn ghi hình cuối đến hết. Cả bốn, khi được hỏi riêng, đều nói khuôn mặt không nhìn đối tượng. Nó nhìn ra ngoài khung hình, nhìn họ.\n\nCả bốn sau đó đều xin chuyển sang phòng không có cầu thang.\n\nGiả thuyết: SCP-087-1 không muốn người đi xuống. Nó muốn người đang xem.'] },
  n9: { t: ['Ward chart, D-9035', 'Bệnh án, D-9035'], b: [
    'Subject does not speak. Subject does not sleep unless the camera in the room is unplugged.\n\nWhen it is unplugged he sleeps very well.',
    'Đối tượng không nói. Đối tượng không ngủ, trừ khi camera trong phòng được rút điện.\n\nKhi rút điện, anh ta ngủ rất ngon.'] },
  n10: { t: ['Observation room: standing instruction', 'Phòng quan sát: chỉ thị thường trực'], b: [
    'The body camera has a cut-off on the side of the housing. Holding it for three seconds (X) ends the recording for good.\n\nSubjects are NOT to be told this. Without a picture there is nothing for us to study.\n\n[in pencil] and nothing for it to look through',
    'Camera đeo người có nút ngắt ở cạnh vỏ máy. Giữ nút trong ba giây (X) sẽ kết thúc việc ghi hình vĩnh viễn.\n\nKHÔNG được cho đối tượng biết điều này. Không có hình ảnh thì chúng ta không có gì để nghiên cứu.\n\n[viết bằng bút chì] và nó cũng không có gì để nhìn qua'] },
  n11: { t: ['Under the blanket, D-9884', 'Dưới tấm chăn, D-9884'], b: [
    'I turned round once at four hundred and sixty nine because he told me to.\n\nIf you go up from here do it for somebody at the door. Not for the voice.',
    'Tôi đã quay lại một lần ở tầng bốn trăm sáu mươi chín vì ông ta bảo vậy.\n\nNếu bạn đi lên từ đây, hãy làm vì người đang đợi ở cửa. Đừng làm vì giọng nói đó.'] },
};
export const PAGE_COUNT = Object.keys(PAGES).length;
