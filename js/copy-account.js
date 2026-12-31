// 온라인 헌금·선교지 사역 페이지: 버튼을 누르면 계좌번호를 복사한다
const copyButton = document.querySelector('.copy-account');

copyButton.addEventListener('click', async () => {
  const accountNumber = copyButton.dataset.account;

  try {
    await navigator.clipboard.writeText(accountNumber);
    copyButton.textContent = '복사했습니다';
    setTimeout(() => { copyButton.textContent = '계좌번호 복사'; }, 2000);
  } catch (error) {
    console.error('복사 실패:', error);
    alert('계좌번호: ' + accountNumber);
  }
});
