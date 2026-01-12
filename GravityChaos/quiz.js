/**
 * GRAVITY CHAOS - Quiz System
 * Handles mid-game quiz interruptions that trigger rule changes
 */

// ===========================================
// QUESTION BANK
// ===========================================

const QUESTIONS = [
    // Simple Math
    {
        question: "5 + 7 = ?",
        answers: ["10", "12", "14"],
        correct: 1
    },
    {
        question: "8 × 3 = ?",
        answers: ["21", "24", "27"],
        correct: 1
    },
    {
        question: "15 - 9 = ?",
        answers: ["4", "6", "8"],
        correct: 1
    },
    {
        question: "36 ÷ 6 = ?",
        answers: ["5", "6", "7"],
        correct: 1
    },
    {
        question: "9 × 9 = ?",
        answers: ["72", "81", "90"],
        correct: 1
    },
    {
        question: "100 - 37 = ?",
        answers: ["63", "67", "73"],
        correct: 0
    },
    {
        question: "12 × 4 = ?",
        answers: ["44", "48", "52"],
        correct: 1
    },
    {
        question: "7 + 8 + 9 = ?",
        answers: ["22", "24", "26"],
        correct: 1
    },
    
    // Quick Trivia
    {
        question: "How many legs does a spider have?",
        answers: ["6", "8", "10"],
        correct: 1
    },
    {
        question: "What color is a stop sign?",
        answers: ["Yellow", "Red", "Orange"],
        correct: 1
    },
    {
        question: "How many days in a week?",
        answers: ["5", "6", "7"],
        correct: 2
    },
    {
        question: "What planet are we on?",
        answers: ["Mars", "Earth", "Venus"],
        correct: 1
    },
    {
        question: "Which is biggest?",
        answers: ["Cat", "Elephant", "Dog"],
        correct: 1
    },
    {
        question: "What comes after 99?",
        answers: ["100", "98", "101"],
        correct: 0
    },
    {
        question: "How many sides on a triangle?",
        answers: ["3", "4", "5"],
        correct: 0
    },
    {
        question: "What's the opposite of hot?",
        answers: ["Warm", "Cold", "Cool"],
        correct: 1
    },
    
    // Pattern Recognition
    {
        question: "2, 4, 6, 8, ... ?",
        answers: ["9", "10", "12"],
        correct: 1
    },
    {
        question: "1, 3, 5, 7, ... ?",
        answers: ["8", "9", "10"],
        correct: 1
    },
    {
        question: "10, 20, 30, ... ?",
        answers: ["35", "40", "45"],
        correct: 1
    },
    
    // Fun/Random
    {
        question: "Pick the BIGGEST number!",
        answers: ["99", "100", "98"],
        correct: 1
    },
    {
        question: "Which rhymes with 'cat'?",
        answers: ["Dog", "Bat", "Fish"],
        correct: 1
    },
    {
        question: "How many fingers on two hands?",
        answers: ["8", "10", "12"],
        correct: 1
    },
    {
        question: "What shape is a pizza?",
        answers: ["Square", "Circle", "Triangle"],
        correct: 1
    },
    {
        question: "Half of 20 is?",
        answers: ["5", "10", "15"],
        correct: 1
    }
];

// ===========================================
// QUIZ MANAGER CLASS
// ===========================================

export class QuizManager {
    constructor(config, ui, onAnswerCallback) {
        this.config = config;
        this.ui = ui;
        this.onAnswer = onAnswerCallback;
        
        // Timing
        this.timeSinceLastQuiz = 0;
        this.quizInterval = config.quizInterval;
        this.quizDuration = config.quizDuration;
        
        // State
        this.running = false;
        this.lastTime = 0;
        this.isShowingQuiz = false;
        this.quizTimeout = null;
        
        // Track used questions to avoid repeats
        this.usedQuestions = new Set();
    }
    
    // ===========================================
    // LIFECYCLE
    // ===========================================
    
    start() {
        this.running = true;
        this.lastTime = performance.now();
        this.timeSinceLastQuiz = 0;
        this.isShowingQuiz = false;
        this.usedQuestions.clear();
    }
    
    stop() {
        this.running = false;
        if (this.quizTimeout) {
            clearTimeout(this.quizTimeout);
            this.quizTimeout = null;
        }
    }
    
    // ===========================================
    // UPDATE
    // ===========================================
    
    shouldTrigger() {
        if (!this.running || this.isShowingQuiz) return false;
        
        const now = performance.now();
        const delta = now - this.lastTime;
        this.lastTime = now;
        
        this.timeSinceLastQuiz += delta;
        
        // Add some randomness to quiz timing
        const randomizedInterval = this.quizInterval + (Math.random() - 0.5) * 5000;
        
        return this.timeSinceLastQuiz >= randomizedInterval;
    }
    
    // ===========================================
    // QUIZ DISPLAY
    // ===========================================
    
    show() {
        this.isShowingQuiz = true;
        this.timeSinceLastQuiz = 0;
        
        // Get a random question
        const question = this.getRandomQuestion();
        
        // Show the quiz UI
        this.ui.showQuiz(
            question.question,
            question.answers,
            question.correct,
            (wasCorrect) => {
                this.isShowingQuiz = false;
                this.onAnswer(wasCorrect);
            }
        );
        
        // Set timeout for auto-answer (wrong) if they don't respond
        this.quizTimeout = setTimeout(() => {
            if (this.isShowingQuiz) {
                this.isShowingQuiz = false;
                this.ui.hideQuiz();
                this.onAnswer(false); // Treat timeout as wrong answer
            }
        }, this.quizDuration);
    }
    
    // ===========================================
    // QUESTION SELECTION
    // ===========================================
    
    getRandomQuestion() {
        // Reset used questions if we've used them all
        if (this.usedQuestions.size >= QUESTIONS.length) {
            this.usedQuestions.clear();
        }
        
        // Find an unused question
        let questionIndex;
        do {
            questionIndex = Math.floor(Math.random() * QUESTIONS.length);
        } while (this.usedQuestions.has(questionIndex));
        
        this.usedQuestions.add(questionIndex);
        
        // Clone the question and shuffle answers
        const original = QUESTIONS[questionIndex];
        return this.shuffleAnswers(original);
    }
    
    shuffleAnswers(question) {
        // Create array of answer objects with original indices
        const answerObjs = question.answers.map((answer, index) => ({
            text: answer,
            isCorrect: index === question.correct
        }));
        
        // Shuffle using Fisher-Yates
        for (let i = answerObjs.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [answerObjs[i], answerObjs[j]] = [answerObjs[j], answerObjs[i]];
        }
        
        // Find new correct index
        const newCorrect = answerObjs.findIndex(a => a.isCorrect);
        
        return {
            question: question.question,
            answers: answerObjs.map(a => a.text),
            correct: newCorrect
        };
    }
}

// ===========================================
// EXPORTS
// ===========================================

export { QUESTIONS };
