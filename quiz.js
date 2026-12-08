const form = document.querySelector('#quiz-form');
const score = document.querySelector('#score');
const questions = [...form.querySelectorAll('.question')];
form.addEventListener('submit', event => {
  event.preventDefault();
  let right = 0;
  let unanswered = 0;
  for (const question of questions) {
    const answer = question.querySelector('input:checked');
    const ok = answer?.value === question.dataset.answer;
    right += Number(ok);
    unanswered += Number(!answer);
    question.classList.toggle('correct', ok);
    question.classList.toggle('incorrect', Boolean(answer) && !ok);
    const prefix = !answer ? 'Senza risposta. ' : ok ? 'Corretto. ' : 'Da rivedere. ';
    question.querySelector('.feedback').textContent = prefix + question.dataset.reason;
  }
  score.textContent = right + ' risposte corrette su ' + questions.length + (unanswered ? ' · ' + unanswered + ' senza risposta' : '');
  score.focus();
});
form.addEventListener('reset', () => {
  for (const question of questions) {
    question.classList.remove('correct', 'incorrect');
    question.querySelector('.feedback').textContent = '';
  }
  score.textContent = '';
});
