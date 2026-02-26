import express from 'express'
import cors from 'cors'
import kosRouter from './routers/kosRouter'
import userRouter from './routers/userRouter'
import bookingRouter from './routers/bookingRouter'
import reviewRouter from './routers/reviewRouter'
import dashboardRouter from "./routers/dashboardRouter";
import historyRouter from './routers/historyRouter'
import path from 'path'


const PORT: number = 8000
const app = express()
app.use(cors())
app.use(express.json())

// Update dashboard route to include /owner prefix
app.use('/owner/dashboard', dashboardRouter)
app.use('/society/dashboard', dashboardRouter)

app.use('/kos', kosRouter)   
app.use('/user', userRouter)
app.use('/booking', bookingRouter)
app.use('/review', reviewRouter)
app.use('/history', historyRouter)
// ✅ Gunakan path dari root project, bukan dari dist
app.use(
  '/kos_picture',
  express.static(path.join(__dirname, '..', 'public', 'kos_picture'))
);
app.use(
  '/user_picture',
  express.static(path.join(__dirname, '..', 'public', 'user_picture'))
);

// app.use('/kos_picture', express.static(path.join(__dirname, 'public/kos_picture')));
// app.use('/user_picture', express.static(path.join(__dirname, 'public/user_picture')));

// // dashboard endpoints
// app.use("/dashboard", dashboardRouter);

//set public folder as static
app.use(express.static(path.join(__dirname, '..', 'public')))

app.listen(PORT,() => {
    console.log(`[server]: Server is running at http:localhost:${PORT}`)
})

